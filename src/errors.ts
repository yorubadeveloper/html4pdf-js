/** Base error class for all html4pdf errors. */
export class Html4PdfError extends Error {
  public readonly statusCode: number | undefined;

  constructor(message: string, statusCode?: number) {
    super(message);
    this.name = "Html4PdfError";
    this.statusCode = statusCode;
    // Fix prototype chain for instanceof checks
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** Thrown when the API key is invalid or missing (HTTP 401). */
export class AuthenticationError extends Html4PdfError {
  constructor(message = "Invalid or missing API key") {
    super(message, 401);
    this.name = "AuthenticationError";
  }
}

/** Thrown when the account has insufficient credits (HTTP 402). */
export class InsufficientCreditsError extends Html4PdfError {
  constructor(message = "Insufficient credits") {
    super(message, 402);
    this.name = "InsufficientCreditsError";
  }
}

/** Thrown when the request is malformed or missing required fields (HTTP 400). */
export class InvalidRequestError extends Html4PdfError {
  constructor(message = "Invalid request") {
    super(message, 400);
    this.name = "InvalidRequestError";
  }
}

/** Thrown when the rate limit is exceeded (HTTP 429). */
export class RateLimitError extends Html4PdfError {
  constructor(message = "Rate limit exceeded") {
    super(message, 429);
    this.name = "RateLimitError";
  }
}

/** Thrown when PDF generation fails on the server (HTTP 500). */
export class GenerationError extends Html4PdfError {
  constructor(message = "PDF generation failed") {
    super(message, 500);
    this.name = "GenerationError";
  }
}

/**
 * Throw a typed error based on the HTTP status code and response body.
 * @internal
 */
export function throwForStatus(
  status: number,
  body: Record<string, unknown> | string
): never {
  const message =
    typeof body === "string"
      ? body
      : (body.error as string) ?? (body.message as string) ?? "";

  switch (status) {
    case 401:
      throw new AuthenticationError(message || undefined);
    case 402:
      throw new InsufficientCreditsError(message || undefined);
    case 400:
      throw new InvalidRequestError(message || undefined);
    case 429:
      throw new RateLimitError(message || undefined);
    default:
      if (status >= 500) {
        throw new GenerationError(message || undefined);
      }
      throw new Html4PdfError(
        message || `HTTP ${status}`,
        status
      );
  }
}
