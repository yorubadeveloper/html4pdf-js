import type { PDFMetadata } from "./types.js";

/**
 * Detect whether we're running in Node.js (has `fs.writeFile`).
 * @internal
 */
function isNode(): boolean {
  return (
    typeof process !== "undefined" &&
    process.versions != null &&
    process.versions.node != null
  );
}

/**
 * Result of a PDF generation request.
 *
 * Contains the raw PDF bytes and metadata about the request.
 */
export class PDFResult {
  /** Raw PDF content as a Uint8Array. Works in all runtimes. */
  public readonly bytes: Uint8Array;

  /** Number of API credits remaining after this request. */
  public readonly creditsRemaining: number | undefined;

  /** Metadata about the generated PDF. */
  public readonly metadata: PDFMetadata | undefined;

  constructor(
    bytes: Uint8Array,
    creditsRemaining?: number,
    metadata?: PDFMetadata
  ) {
    this.bytes = bytes;
    this.creditsRemaining = creditsRemaining;
    this.metadata = metadata;
  }

  /** Size of the PDF in bytes. */
  get size(): number {
    return this.bytes.length;
  }

  /**
   * Save the PDF to a file (Node.js only).
   *
   * @param path - File path to write to.
   * @returns Promise that resolves when the file is written.
   * @throws Error if called in a non-Node environment.
   */
  async save(path: string): Promise<void> {
    if (!isNode()) {
      throw new Error(
        "PDFResult.save() is only available in Node.js. " +
          "Use result.bytes to access the raw Uint8Array in the browser."
      );
    }

    // Dynamic import to keep the bundle browser-safe
    const { writeFile } = await import("node:fs/promises");
    await writeFile(path, this.bytes);
  }

  /**
   * Create a Blob from the PDF bytes (browser environments).
   *
   * @returns Blob with application/pdf MIME type.
   */
  toBlob(): Blob {
    return new Blob([this.bytes as BlobPart], { type: "application/pdf" });
  }

  /**
   * Create a PDFResult from a JSON API response containing a Base64-encoded PDF.
   * @internal
   */
  static fromJSONResponse(data: {
    pdf: string;
    creditsRemaining?: number;
    metadata?: PDFMetadata;
  }): PDFResult {
    const binaryString = atob(data.pdf);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return new PDFResult(bytes, data.creditsRemaining, data.metadata);
  }

  /**
   * Create a PDFResult from a binary API response.
   * @internal
   */
  static fromBinaryResponse(
    bytes: Uint8Array,
    creditsRemaining?: number
  ): PDFResult {
    return new PDFResult(bytes, creditsRemaining, {
      fileSize: bytes.length,
    });
  }
}
