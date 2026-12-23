// Core domain types for the interactive document-validation demo.

export type RuleSeverity = 'error' | 'warning';

/** A single policy check a customer requires. */
export interface PolicyRule {
  id: string;
  title: string; // short label shown in the UI
  description: string; // instruction the model evaluates against the documents
  severity: RuleSeverity; // 'error' can reject the batch; 'warning' is advisory
}

/** A customer whose policies the uploaded documents are validated against. */
export interface Customer {
  id: string;
  name: string;
  industry: string;
  region: string;
  blurb: string;
  requiredDocuments: string[];
  rules: PolicyRule[];
}

/** A document the user has uploaded (or loaded from a sample set). */
export interface UploadedFile {
  id: string;
  file: File;
  name: string;
  mimeType: string;
  sizeBytes: number;
  objectUrl: string; // for in-app preview
}

export type RuleStatus = 'pass' | 'fail' | 'warning';

/** A highlight box in PDF point coordinates (72 dpi), top-left origin. */
export interface Highlight {
  page: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The outcome of evaluating one PolicyRule against the documents. */
export interface RuleResult {
  ruleId: string;
  status: RuleStatus;
  finding: string; // what the model concluded
  evidence?: string; // supporting value/quote pulled from the documents
  locator?: string; // short verbatim text, copied exactly from the document, to highlight
  relatedDocuments: string[]; // file names this result draws on
}

export interface ExtractedField {
  label: string;
  value: string;
}

/** The model's read of a single uploaded document. */
export interface DocumentAnalysis {
  fileName: string;
  detectedType: string;
  summary: string;
  keyFields: ExtractedField[];
}

export type OverallStatus = 'approved' | 'rejected';

/** The full validation report returned for a batch. */
export interface ValidationReport {
  overallStatus: OverallStatus;
  summary: string;
  referenceNumber: string; // primary identifier (invoice no., else B/L or shipment ref)
  documents: DocumentAnalysis[];
  ruleResults: RuleResult[];
  customerId: string;
  customerName: string;
  generatedAt: string;
}

/** A pre-built set of documents the user can load instead of uploading. */
export interface SampleSet {
  id: string;
  label: string;
  customerId: string;
  expectedOutcome: OverallStatus;
  note: string;
  files: { name: string; url: string }[];
}
