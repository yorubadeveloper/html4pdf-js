// ---------------------------------------------------------------------------
// Page / layout types
// ---------------------------------------------------------------------------

/** Supported page size formats. */
export type PageFormat = "A3" | "A4" | "A5" | "Letter" | "Legal" | "Tabloid";

/** Response format — Base64 JSON or raw binary PDF. */
export type ResponseFormat = "base64" | "binary";

/** Page margins. Values can include units: px, in, cm, mm. */
export interface Margins {
  top?: string;
  right?: string;
  bottom?: string;
  left?: string;
}

/** PDF rendering and layout options. */
export interface PDFOptions {
  /** Page size format. */
  format?: PageFormat;
  /** Render in landscape orientation. */
  landscape?: boolean;
  /** Include background graphics. */
  printBackground?: boolean;
  /** Rendering scale (0.1–2.0). */
  scale?: number;
  /** Custom page width (e.g. "210mm"). */
  width?: string;
  /** Custom page height (e.g. "297mm"). */
  height?: string;
  /** Page margins. */
  margins?: Margins;
  /** CSS selector to wait for before rendering. */
  waitForSelector?: string;
  /** Maximum wait time in milliseconds for page load. */
  timeout?: number;
}

// ---------------------------------------------------------------------------
// Invoice template
// ---------------------------------------------------------------------------

export interface InvoiceItem {
  description: string;
  quantity: number;
  rate: number;
  amount: number;
}

export interface InvoiceCompany {
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  logo?: string;
}

export interface InvoiceClient {
  name: string;
  email?: string;
  phone?: string;
  address?: string;
}

export interface InvoiceInfo {
  number: string;
  date: string;
  dueDate?: string;
}

export interface InvoiceData {
  company: InvoiceCompany;
  client: InvoiceClient;
  invoice: InvoiceInfo;
  items: InvoiceItem[];
  subtotal: number;
  total: number;
  tax?: number;
  discount?: number;
  notes?: string;
}

// ---------------------------------------------------------------------------
// Receipt template
// ---------------------------------------------------------------------------

export interface ReceiptItem {
  name: string;
  price: number;
  quantity?: number;
  total?: number;
}

export interface ReceiptBusiness {
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  logo?: string;
}

export interface ReceiptInfo {
  number: string;
  date: string;
}

export interface ReceiptData {
  business: ReceiptBusiness;
  receipt: ReceiptInfo;
  items: ReceiptItem[];
  subtotal: number;
  total: number;
  paymentMethod?: string;
  tax?: number;
  footer?: string;
}

// ---------------------------------------------------------------------------
// Contract template
// ---------------------------------------------------------------------------

export interface ContractParty {
  name: string;
  title?: string;
  company?: string;
  address?: string;
}

export interface ContractTerm {
  title: string;
  content: string;
}

export interface ContractSignature {
  name: string;
  title?: string;
  date?: string;
}

export interface ContractData {
  title: string;
  date: string;
  parties: ContractParty[];
  terms: ContractTerm[];
  signatures?: ContractSignature[];
}

// ---------------------------------------------------------------------------
// Template theme
// ---------------------------------------------------------------------------

export interface TemplateTheme {
  primaryColor?: string;
}

// ---------------------------------------------------------------------------
// Template request types
// ---------------------------------------------------------------------------

export interface InvoiceTemplateRequest {
  type: "invoice";
  data: InvoiceData;
  theme?: TemplateTheme;
}

export interface ReceiptTemplateRequest {
  type: "receipt";
  data: ReceiptData;
  theme?: TemplateTheme;
}

export interface ContractTemplateRequest {
  type: "contract";
  data: ContractData;
  theme?: TemplateTheme;
}

export type TemplateRequest =
  | InvoiceTemplateRequest
  | ReceiptTemplateRequest
  | ContractTemplateRequest;

// ---------------------------------------------------------------------------
// API request
// ---------------------------------------------------------------------------

export interface GenerateHTMLRequest {
  html: string;
  options?: PDFOptions;
  responseFormat?: ResponseFormat;
  webhook?: boolean;
}

export interface GenerateURLRequest {
  url: string;
  options?: PDFOptions;
  webhook?: boolean;
}

export interface GenerateTemplateRequest {
  template: TemplateRequest;
  options?: PDFOptions;
  responseFormat?: ResponseFormat;
  webhook?: boolean;
}

export type GenerateRequest =
  | GenerateHTMLRequest
  | GenerateURLRequest
  | GenerateTemplateRequest;

// ---------------------------------------------------------------------------
// API response
// ---------------------------------------------------------------------------

export interface PDFMetadata {
  fileSize?: number;
  processingTime?: number;
  source?: string;
  format?: string;
}

export interface JSONResponse {
  success: boolean;
  pdf: string;
  creditsRemaining?: number;
  metadata?: PDFMetadata;
}

export interface WebhookPayload {
  success: boolean;
  pdf?: string;
  creditsRemaining?: number;
  metadata?: PDFMetadata;
  error?: string;
}

// ---------------------------------------------------------------------------
// Client options
// ---------------------------------------------------------------------------

export interface ClientOptions {
  /** Base URL for the API. Defaults to https://api.html4pdf.com */
  baseUrl?: string;
  /** Request timeout in milliseconds. Defaults to 60000. */
  timeout?: number;
  /** Custom fetch implementation. Defaults to global fetch. */
  fetch?: typeof fetch;
}
