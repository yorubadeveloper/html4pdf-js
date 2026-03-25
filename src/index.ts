/**
 * html4pdf — Official JavaScript/TypeScript SDK for the html4pdf API.
 *
 * A simple, privacy-first HTML to PDF generation service.
 *
 * @example
 * ```ts
 * import { Html4Pdf } from "html4pdf";
 *
 * const client = new Html4Pdf("your-api-key");
 * const result = await client.fromHTML("<h1>Hello World</h1>");
 * await result.save("hello.pdf"); // Node.js
 * // or: result.bytes              // Uint8Array in any runtime
 * ```
 *
 * @packageDocumentation
 */

export { Html4Pdf } from "./client.js";
export { PDFResult } from "./result.js";
export {
  Html4PdfError,
  AuthenticationError,
  InsufficientCreditsError,
  InvalidRequestError,
  RateLimitError,
  GenerationError,
} from "./errors.js";
export type {
  // Options
  PageFormat,
  ResponseFormat,
  Margins,
  PDFOptions,
  ClientOptions,
  // Invoice
  InvoiceItem,
  InvoiceCompany,
  InvoiceClient,
  InvoiceInfo,
  InvoiceData,
  // Receipt
  ReceiptItem,
  ReceiptBusiness,
  ReceiptInfo,
  ReceiptData,
  // Contract
  ContractParty,
  ContractTerm,
  ContractSignature,
  ContractData,
  // Template
  TemplateTheme,
  InvoiceTemplateRequest,
  ReceiptTemplateRequest,
  ContractTemplateRequest,
  TemplateRequest,
  // Request / Response
  GenerateHTMLRequest,
  GenerateURLRequest,
  GenerateTemplateRequest,
  GenerateRequest,
  PDFMetadata,
  JSONResponse,
  WebhookPayload,
} from "./types.js";
