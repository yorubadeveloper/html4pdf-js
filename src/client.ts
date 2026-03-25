import { throwForStatus } from "./errors.js";
import { PDFResult } from "./result.js";
import type {
  ClientOptions,
  GenerateRequest,
  PDFOptions,
  ResponseFormat,
  TemplateRequest,
} from "./types.js";

const DEFAULT_BASE_URL = "https://api.html4pdf.com";
const DEFAULT_TIMEOUT = 60_000;

/** @internal */
interface RequestBody {
  html?: string;
  url?: string;
  template?: TemplateRequest;
  options?: PDFOptions;
  responseFormat?: ResponseFormat;
  webhook?: boolean;
}

/**
 * html4pdf API client.
 *
 * Uses the native `fetch` API — works in Node 18+, browsers,
 * Cloudflare Workers, Deno, and Bun with zero runtime dependencies.
 *
 * @example
 * ```ts
 * import { Html4Pdf } from "html4pdf";
 *
 * const client = new Html4Pdf("your-api-key");
 * const result = await client.fromHTML("<h1>Hello</h1>");
 * await result.save("hello.pdf");
 * ```
 */
export class Html4Pdf {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly timeout: number;
  private readonly _fetch: typeof fetch;

  constructor(apiKey: string, options: ClientOptions = {}) {
    if (!apiKey) {
      throw new Error("API key is required");
    }
    this.apiKey = apiKey;
    this.baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, "");
    this.timeout = options.timeout ?? DEFAULT_TIMEOUT;
    this._fetch = options.fetch ?? globalThis.fetch;
  }

  // -----------------------------------------------------------------------
  // Public API
  // -----------------------------------------------------------------------

  /**
   * Generate a PDF from raw HTML.
   *
   * @param html - HTML string to convert.
   * @param options - PDF rendering options.
   * @param responseFormat - "base64" (default) or "binary".
   * @param webhook - Force webhook (true), force sync (false), or dashboard default (undefined).
   */
  async fromHTML(
    html: string,
    options?: {
      options?: PDFOptions;
      responseFormat?: ResponseFormat;
      webhook?: boolean;
    }
  ): Promise<PDFResult> {
    return this._generate({
      html,
      ...options,
    } satisfies RequestBody);
  }

  /**
   * Generate a PDF from a public URL.
   *
   * Note: URL conversion typically requires a configured webhook
   * and costs 2 credits.
   *
   * @param url - Public URL to convert.
   * @param options - PDF rendering options.
   * @param webhook - Force webhook/sync delivery.
   */
  async fromURL(
    url: string,
    options?: {
      options?: PDFOptions;
      webhook?: boolean;
    }
  ): Promise<PDFResult> {
    return this._generate({
      url,
      ...options,
    } satisfies RequestBody);
  }

  /**
   * Generate a PDF from a template.
   *
   * @param template - Template type, data, and optional theme.
   * @param options - PDF rendering options.
   * @param responseFormat - "base64" or "binary".
   * @param webhook - Force webhook/sync delivery.
   */
  async fromTemplate(
    template: TemplateRequest,
    options?: {
      options?: PDFOptions;
      responseFormat?: ResponseFormat;
      webhook?: boolean;
    }
  ): Promise<PDFResult> {
    return this._generate({
      template,
      ...options,
    } satisfies RequestBody);
  }

  /**
   * Low-level generate method. Accepts the raw request body.
   *
   * Prefer `fromHTML()`, `fromURL()`, or `fromTemplate()` for typed convenience.
   */
  async generate(request: GenerateRequest): Promise<PDFResult> {
    return this._generate(request as unknown as RequestBody);
  }

  // -----------------------------------------------------------------------
  // Internal
  // -----------------------------------------------------------------------

  /** @internal */
  private async _generate(
    request: RequestBody
  ): Promise<PDFResult> {
    const isBinary = request.responseFormat === "binary";

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await this._fetch(
        `${this.baseUrl}/generate-pdf`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(request),
          signal: controller.signal,
        }
      );

      if (!response.ok) {
        let body: Record<string, unknown> | string;
        try {
          body = (await response.json()) as Record<string, unknown>;
        } catch {
          body = await response.text();
        }
        throwForStatus(response.status, body);
      }

      if (isBinary) {
        const arrayBuffer = await response.arrayBuffer();
        const bytes = new Uint8Array(arrayBuffer);
        const creditsRemainingStr = response.headers.get(
          "X-Credits-Remaining"
        );
        return PDFResult.fromBinaryResponse(
          bytes,
          creditsRemainingStr ? parseInt(creditsRemainingStr, 10) : undefined
        );
      }

      const data = (await response.json()) as {
        success: boolean;
        pdf: string;
        creditsRemaining?: number;
        metadata?: {
          fileSize?: number;
          processingTime?: number;
          source?: string;
          format?: string;
        };
      };

      return PDFResult.fromJSONResponse(data);
    } finally {
      clearTimeout(timeoutId);
    }
  }
}
