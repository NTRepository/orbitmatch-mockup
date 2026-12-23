import { Customer, UploadedFile, ValidationReport, RuleResult, DocumentAnalysis } from '../types';

// ---------------------------------------------------------------------------
// Single integration seam for the Gemini document-reading call.
//
// The browser NEVER holds the API key. It always calls a proxy that injects the
// key server-side:
//
//   Local development:  the same-origin dev proxy at `/gemini` (src/setupProxy.js),
//     which reads the key from the server-side GEMINI_API_KEY env var.
//
//   Production (GCP):   set REACT_APP_GEMINI_PROXY_URL to your Cloud Run /
//     Cloud Function base URL. The browser then calls `<base>/v1beta/models/...`
//     and your service injects the key. Same request shape, no code change.
//
// Because the call is same-origin (dev) or to your own proxy (prod), it also
// avoids browser CORS and client-side network interception.
// ---------------------------------------------------------------------------

const MODEL = process.env.REACT_APP_GEMINI_MODEL || 'gemini-2.5-flash';
// Base the request is sent to. Default: the same-origin dev proxy.
const PROXY_BASE = process.env.REACT_APP_GEMINI_PROXY_URL || '/gemini';

export function isConfigured(): boolean {
  // The key lives on the proxy (dev server or GCP), not the client, so the
  // client is always "configured" — a missing server key surfaces as an error
  // from the request itself.
  return true;
}

export function configHint(): string {
  if (process.env.REACT_APP_GEMINI_PROXY_URL) {
    return `Routing through proxy ${PROXY_BASE} (model ${MODEL}).`;
  }
  return `Routing through the local dev proxy /gemini (model ${MODEL}). Set GEMINI_API_KEY in .env.local.`;
}

/** Browser-safe base64 encoding of a File's bytes (chunked to avoid call-stack limits). */
async function fileToBase64(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const bytes = new Uint8Array(buf);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode.apply(null, Array.from(slice));
  }
  return btoa(binary);
}

function buildPrompt(customer: Customer, fileNames: string[]): string {
  const rules = customer.rules
    .map((r) => `- [${r.id}] (${r.severity.toUpperCase()}) ${r.title}: ${r.description}`)
    .join('\n');
  const required = customer.requiredDocuments.map((d) => `- ${d}`).join('\n');

  return `You are a trade-finance document validation engine for a logistics platform.

You have been given a batch of uploaded trade documents (provided as files, in this order: ${fileNames.join(
    ', '
  )}). They were submitted for the customer "${customer.name}" (${customer.industry}; ${customer.region}).

Read every document carefully and extract the ACTUAL values printed on them. Never invent data. If a value or an entire document type is absent, treat it as missing.

REQUIRED DOCUMENT TYPES for this customer:
${required}

VALIDATION RULES — evaluate each rule independently and return a result for every rule id:
${rules}

For each rule set "status":
- "pass"  — the documents satisfy the rule.
- "fail"  — the documents violate the rule, or a required document/field needed for the rule is missing.
- "warning" — a minor or advisory concern (use only for WARNING-severity rules).

Set "overallStatus" to "rejected" if ANY error-severity rule fails; otherwise "approved".

In "finding" explain the conclusion in one sentence. In "evidence" quote the specific value(s) you read from the documents that justify it. In "locator" put a SHORT string (a few words or a number/value) copied EXACTLY and verbatim as it is printed in the relevant document — this is used to find and highlight that text in the document, so it must match the document's wording character-for-character (e.g. "EUR 53,500.00", "FOB Haiphong", "Country of Origin: Bangladesh"); leave it empty only if nothing specific applies. In "relatedDocuments" list the file name(s) the result draws on, using the exact file names given above.

Also return, for each uploaded document, the detected document type, a one-line summary, and the key fields you extracted (party names, invoice number, totals, currency, Incoterm, country of origin, weights, dates, etc.).

Set "referenceNumber" to the single best identifier for this batch, copied exactly as printed: prefer the Commercial Invoice number; if there is none, use the Bill of Lading number, then a shipment/booking reference, then the Letter of Credit number. Leave it empty only if no identifier exists.

Respond ONLY with JSON that matches the provided schema.`;
}

// OpenAPI-subset schema understood by Gemini's responseSchema.
const responseSchema = {
  type: 'object',
  properties: {
    overallStatus: { type: 'string', enum: ['approved', 'rejected'] },
    summary: { type: 'string' },
    referenceNumber: { type: 'string' },
    documents: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          fileName: { type: 'string' },
          detectedType: { type: 'string' },
          summary: { type: 'string' },
          keyFields: {
            type: 'array',
            items: {
              type: 'object',
              properties: { label: { type: 'string' }, value: { type: 'string' } },
              required: ['label', 'value'],
            },
          },
        },
        required: ['fileName', 'detectedType', 'summary', 'keyFields'],
      },
    },
    ruleResults: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          ruleId: { type: 'string' },
          status: { type: 'string', enum: ['pass', 'fail', 'warning'] },
          finding: { type: 'string' },
          evidence: { type: 'string' },
          locator: { type: 'string' },
          relatedDocuments: { type: 'array', items: { type: 'string' } },
        },
        required: ['ruleId', 'status', 'finding', 'relatedDocuments'],
      },
    },
  },
  required: ['overallStatus', 'summary', 'referenceNumber', 'documents', 'ruleResults'],
};

export async function validateDocuments(
  customer: Customer,
  files: UploadedFile[]
): Promise<ValidationReport> {
  if (!isConfigured()) {
    throw new Error(configHint());
  }
  if (files.length === 0) {
    throw new Error('Upload at least one document before validating.');
  }

  const parts: unknown[] = [];
  for (const f of files) {
    const data = await fileToBase64(f.file);
    parts.push({ inline_data: { mime_type: f.mimeType || 'application/pdf', data } });
  }
  parts.push({ text: buildPrompt(customer, files.map((f) => f.name)) });

  const body = {
    contents: [{ role: 'user', parts }],
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema,
      temperature: 0.1,
    },
  };

  // Same-origin (dev) or your own proxy (prod). No key on the client at all —
  // the proxy adds it server-side.
  const url = `${PROXY_BASE}/v1beta/models/${MODEL}:generateContent`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`Gemini request failed (${res.status}). ${txt.slice(0, 300)}`);
  }

  const json = await res.json();
  const text: string =
    json?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || '').join('') ?? '';

  if (!text) {
    throw new Error('Gemini returned an empty response.');
  }

  let parsed: {
    overallStatus?: string;
    summary?: string;
    referenceNumber?: string;
    documents?: DocumentAnalysis[];
    ruleResults?: RuleResult[];
  };
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('Could not parse the validation response as JSON.');
  }

  return {
    overallStatus: parsed.overallStatus === 'rejected' ? 'rejected' : 'approved',
    summary: parsed.summary || '',
    referenceNumber: parsed.referenceNumber || '',
    documents: parsed.documents || [],
    ruleResults: parsed.ruleResults || [],
    customerId: customer.id,
    customerName: customer.name,
    generatedAt: new Date().toISOString(),
  };
}
