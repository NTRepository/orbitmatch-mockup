import { pdfjs } from 'react-pdf';

// Reuse the same worker react-pdf uses.
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

// Phrases that identify each document type INSIDE the document text.
// Detection is content-based: a file counts as a type only if its extracted
// text actually contains one of these phrases — the file name is ignored.
const KEYWORD_MAP: Record<string, string[]> = {
  'Commercial Invoice': ['commercial invoice'],
  'Packing List': ['packing list'],
  'Bill of Lading': ['bill of lading'],
  'Certificate of Origin': ['certificate of origin'],
  'Phytosanitary Certificate': ['phytosanitary'],
  'Health Certificate': ['health certificate'],
  'Insurance Certificate': ['insurance certificate', 'certificate of insurance', 'insurance policy'],
  'Letter of Credit': ['letter of credit', 'documentary credit'],
};

function isPdf(file: File): boolean {
  return file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
}

/** Extract the text of a PDF (first few pages), lower-cased. '' if not a PDF or unreadable. */
export async function extractText(file: File): Promise<string> {
  if (!isPdf(file)) return '';
  try {
    const buf = await file.arrayBuffer();
    const pdf = await pdfjs.getDocument({ data: new Uint8Array(buf) }).promise;
    const maxPages = Math.min(pdf.numPages, 5);
    let text = '';
    for (let i = 1; i <= maxPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      text += ' ' + content.items.map((it: unknown) => (it as { str?: string }).str || '').join(' ');
    }
    return text.toLowerCase();
  } catch {
    return '';
  }
}

/** Return the document-type label whose identifying phrase appears in the text, or null. */
export function detectType(text: string, candidateLabels: string[]): string | null {
  if (!text) return null;
  for (const label of candidateLabels) {
    const kws = KEYWORD_MAP[label] || [label.toLowerCase()];
    if (kws.some((k) => text.includes(k))) return label;
  }
  return null;
}

export interface Classification {
  status: 'pending' | 'done';
  detectedType: string | null; // a required-document label, or null if unrecognised
  readable: boolean; // false for images / unreadable PDFs
}

/** Read a file and classify it against the required document labels. */
export async function classifyFile(file: File, candidateLabels: string[]): Promise<Classification> {
  if (!isPdf(file)) {
    return { status: 'done', detectedType: null, readable: false };
  }
  const text = await extractText(file);
  return {
    status: 'done',
    detectedType: detectType(text, candidateLabels),
    readable: text.length > 0,
  };
}
