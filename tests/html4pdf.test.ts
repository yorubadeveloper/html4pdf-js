import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  Html4Pdf,
  PDFResult,
  Html4PdfError,
  AuthenticationError,
  InsufficientCreditsError,
  InvalidRequestError,
  RateLimitError,
  GenerationError,
} from "../src/index.js";
import type {
  InvoiceTemplateRequest,
  ReceiptTemplateRequest,
  ContractTemplateRequest,
} from "../src/index.js";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const API_KEY = "test-api-key-123";
const FAKE_PDF_BYTES = new TextEncoder().encode("%PDF-1.4 fake pdf content");
const FAKE_PDF_B64 = btoa(
  String.fromCharCode(...FAKE_PDF_BYTES)
);

function jsonResponse(overrides: Record<string, unknown> = {}): Response {
  const body = {
    success: true,
    pdf: FAKE_PDF_B64,
    creditsRemaining: 9,
    metadata: { fileSize: FAKE_PDF_BYTES.length, processingTime: 1.23 },
    ...overrides,
  };
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

function binaryResponse(): Response {
  return new Response(FAKE_PDF_BYTES, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "X-Credits-Charged": "1",
      "X-Credits-Remaining": "9",
    },
  });
}

function errorResponse(status: number, error: string): Response {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function createClient(fetchMock: typeof fetch): Html4Pdf {
  return new Html4Pdf(API_KEY, { fetch: fetchMock });
}

// ---------------------------------------------------------------------------
// Error classes
// ---------------------------------------------------------------------------

describe("Error hierarchy", () => {
  it("all errors extend Html4PdfError", () => {
    expect(new AuthenticationError()).toBeInstanceOf(Html4PdfError);
    expect(new InsufficientCreditsError()).toBeInstanceOf(Html4PdfError);
    expect(new InvalidRequestError()).toBeInstanceOf(Html4PdfError);
    expect(new RateLimitError()).toBeInstanceOf(Html4PdfError);
    expect(new GenerationError()).toBeInstanceOf(Html4PdfError);
  });

  it("all errors extend Error", () => {
    expect(new AuthenticationError()).toBeInstanceOf(Error);
    expect(new GenerationError()).toBeInstanceOf(Error);
  });

  it("has correct status codes", () => {
    expect(new AuthenticationError().statusCode).toBe(401);
    expect(new InsufficientCreditsError().statusCode).toBe(402);
    expect(new InvalidRequestError().statusCode).toBe(400);
    expect(new RateLimitError().statusCode).toBe(429);
    expect(new GenerationError().statusCode).toBe(500);
  });

  it("preserves custom messages", () => {
    const err = new AuthenticationError("bad key");
    expect(err.message).toBe("bad key");
  });
});

// ---------------------------------------------------------------------------
// PDFResult
// ---------------------------------------------------------------------------

describe("PDFResult", () => {
  it("fromJSONResponse decodes base64", () => {
    const result = PDFResult.fromJSONResponse({
      pdf: FAKE_PDF_B64,
      creditsRemaining: 9,
      metadata: { fileSize: FAKE_PDF_BYTES.length },
    });
    expect(result.bytes).toEqual(FAKE_PDF_BYTES);
    expect(result.creditsRemaining).toBe(9);
    expect(result.size).toBe(FAKE_PDF_BYTES.length);
  });

  it("fromBinaryResponse stores bytes directly", () => {
    const result = PDFResult.fromBinaryResponse(FAKE_PDF_BYTES, 8);
    expect(result.bytes).toEqual(FAKE_PDF_BYTES);
    expect(result.creditsRemaining).toBe(8);
    expect(result.metadata?.fileSize).toBe(FAKE_PDF_BYTES.length);
  });

  it("toBlob creates a Blob", () => {
    const result = new PDFResult(FAKE_PDF_BYTES);
    const blob = result.toBlob();
    expect(blob).toBeInstanceOf(Blob);
    expect(blob.type).toBe("application/pdf");
    expect(blob.size).toBe(FAKE_PDF_BYTES.length);
  });
});

// ---------------------------------------------------------------------------
// Client constructor
// ---------------------------------------------------------------------------

describe("Html4Pdf constructor", () => {
  it("throws if no API key", () => {
    expect(() => new Html4Pdf("")).toThrow("API key is required");
  });

  it("accepts custom base URL", () => {
    const client = new Html4Pdf(API_KEY, {
      baseUrl: "https://custom.api.com/",
    });
    expect(client).toBeDefined();
  });
});

// ---------------------------------------------------------------------------
// Client.fromHTML
// ---------------------------------------------------------------------------

describe("Html4Pdf.fromHTML", () => {
  it("sends correct request and returns PDFResult (base64)", async () => {
    const mockFetch = vi.fn().mockResolvedValue(jsonResponse());
    const client = createClient(mockFetch);

    const result = await client.fromHTML("<h1>Hello</h1>");

    expect(mockFetch).toHaveBeenCalledOnce();
    const [url, init] = mockFetch.mock.calls[0]!;
    expect(url).toBe("https://api.html4pdf.com/generate-pdf");
    expect(init.method).toBe("POST");
    expect(init.headers.Authorization).toBe(`Bearer ${API_KEY}`);

    const body = JSON.parse(init.body);
    expect(body.html).toBe("<h1>Hello</h1>");
    expect(body.responseFormat).toBeUndefined();

    expect(result.bytes).toEqual(FAKE_PDF_BYTES);
    expect(result.creditsRemaining).toBe(9);
  });

  it("sends binary responseFormat", async () => {
    const mockFetch = vi.fn().mockResolvedValue(binaryResponse());
    const client = createClient(mockFetch);

    const result = await client.fromHTML("<h1>Hello</h1>", {
      responseFormat: "binary",
    });

    const body = JSON.parse(mockFetch.mock.calls[0]![1].body);
    expect(body.responseFormat).toBe("binary");
    expect(result.bytes).toEqual(FAKE_PDF_BYTES);
    expect(result.creditsRemaining).toBe(9);
  });

  it("passes options through", async () => {
    const mockFetch = vi.fn().mockResolvedValue(jsonResponse());
    const client = createClient(mockFetch);

    await client.fromHTML("<p>Test</p>", {
      options: {
        format: "A4",
        landscape: true,
        margins: { top: "1in" },
      },
    });

    const body = JSON.parse(mockFetch.mock.calls[0]![1].body);
    expect(body.options.format).toBe("A4");
    expect(body.options.landscape).toBe(true);
    expect(body.options.margins.top).toBe("1in");
  });

  it("passes webhook through", async () => {
    const mockFetch = vi.fn().mockResolvedValue(jsonResponse());
    const client = createClient(mockFetch);

    await client.fromHTML("<p>hi</p>", { webhook: true });

    const body = JSON.parse(mockFetch.mock.calls[0]![1].body);
    expect(body.webhook).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Client.fromURL
// ---------------------------------------------------------------------------

describe("Html4Pdf.fromURL", () => {
  it("sends url in request body", async () => {
    const mockFetch = vi.fn().mockResolvedValue(jsonResponse());
    const client = createClient(mockFetch);

    await client.fromURL("https://example.com");

    const body = JSON.parse(mockFetch.mock.calls[0]![1].body);
    expect(body.url).toBe("https://example.com");
    expect(body.html).toBeUndefined();
    expect(body.template).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// Client.fromTemplate
// ---------------------------------------------------------------------------

describe("Html4Pdf.fromTemplate", () => {
  it("sends invoice template", async () => {
    const mockFetch = vi.fn().mockResolvedValue(jsonResponse());
    const client = createClient(mockFetch);

    const template: InvoiceTemplateRequest = {
      type: "invoice",
      data: {
        company: { name: "Acme" },
        client: { name: "Client Co" },
        invoice: { number: "INV-001", date: "2026-01-01" },
        items: [
          { description: "Widget", quantity: 1, rate: 10, amount: 10 },
        ],
        subtotal: 10,
        total: 10,
      },
      theme: { primaryColor: "#2563eb" },
    };

    await client.fromTemplate(template);

    const body = JSON.parse(mockFetch.mock.calls[0]![1].body);
    expect(body.template.type).toBe("invoice");
    expect(body.template.data.company.name).toBe("Acme");
    expect(body.template.theme.primaryColor).toBe("#2563eb");
  });

  it("sends receipt template", async () => {
    const mockFetch = vi.fn().mockResolvedValue(jsonResponse());
    const client = createClient(mockFetch);

    const template: ReceiptTemplateRequest = {
      type: "receipt",
      data: {
        business: { name: "Coffee Shop" },
        receipt: { number: "R-1", date: "2026-03-15" },
        items: [{ name: "Latte", price: 4.5 }],
        subtotal: 4.5,
        total: 4.5,
      },
    };

    await client.fromTemplate(template);

    const body = JSON.parse(mockFetch.mock.calls[0]![1].body);
    expect(body.template.type).toBe("receipt");
  });

  it("sends contract template", async () => {
    const mockFetch = vi.fn().mockResolvedValue(jsonResponse());
    const client = createClient(mockFetch);

    const template: ContractTemplateRequest = {
      type: "contract",
      data: {
        title: "Service Agreement",
        date: "2026-06-01",
        parties: [
          { name: "Alice", title: "CEO", company: "Acme" },
          { name: "Bob", company: "Client Co" },
        ],
        terms: [
          { title: "Scope", content: "We do stuff." },
        ],
        signatures: [
          { name: "Alice", title: "CEO", date: "2026-06-01" },
        ],
      },
    };

    await client.fromTemplate(template);

    const body = JSON.parse(mockFetch.mock.calls[0]![1].body);
    expect(body.template.type).toBe("contract");
    expect(body.template.data.parties).toHaveLength(2);
  });
});

// ---------------------------------------------------------------------------
// Client.generate (low-level)
// ---------------------------------------------------------------------------

describe("Html4Pdf.generate", () => {
  it("accepts raw GenerateRequest", async () => {
    const mockFetch = vi.fn().mockResolvedValue(jsonResponse());
    const client = createClient(mockFetch);

    await client.generate({ html: "<p>raw</p>" });

    const body = JSON.parse(mockFetch.mock.calls[0]![1].body);
    expect(body.html).toBe("<p>raw</p>");
  });
});

// ---------------------------------------------------------------------------
// Error handling
// ---------------------------------------------------------------------------

describe("Error handling", () => {
  it("throws AuthenticationError on 401", async () => {
    const mockFetch = vi
      .fn()
      .mockResolvedValue(errorResponse(401, "Invalid API key"));
    const client = createClient(mockFetch);

    await expect(client.fromHTML("<h1>fail</h1>")).rejects.toThrow(
      AuthenticationError
    );
  });

  it("throws InsufficientCreditsError on 402", async () => {
    const mockFetch = vi
      .fn()
      .mockResolvedValue(errorResponse(402, "No credits"));
    const client = createClient(mockFetch);

    await expect(client.fromHTML("<h1>fail</h1>")).rejects.toThrow(
      InsufficientCreditsError
    );
  });

  it("throws InvalidRequestError on 400", async () => {
    const mockFetch = vi
      .fn()
      .mockResolvedValue(errorResponse(400, "Missing input"));
    const client = createClient(mockFetch);

    await expect(client.fromHTML("<h1>fail</h1>")).rejects.toThrow(
      InvalidRequestError
    );
  });

  it("throws RateLimitError on 429", async () => {
    const mockFetch = vi
      .fn()
      .mockResolvedValue(errorResponse(429, "Too many requests"));
    const client = createClient(mockFetch);

    await expect(client.fromHTML("<h1>fail</h1>")).rejects.toThrow(
      RateLimitError
    );
  });

  it("throws GenerationError on 500", async () => {
    const mockFetch = vi
      .fn()
      .mockResolvedValue(errorResponse(500, "Server error"));
    const client = createClient(mockFetch);

    await expect(client.fromHTML("<h1>fail</h1>")).rejects.toThrow(
      GenerationError
    );
  });

  it("throws Html4PdfError on unknown status", async () => {
    const mockFetch = vi
      .fn()
      .mockResolvedValue(errorResponse(418, "I'm a teapot"));
    const client = createClient(mockFetch);

    await expect(client.fromHTML("<h1>fail</h1>")).rejects.toThrow(
      Html4PdfError
    );
  });

  it("preserves error message from API", async () => {
    const mockFetch = vi
      .fn()
      .mockResolvedValue(errorResponse(401, "Key expired"));
    const client = createClient(mockFetch);

    try {
      await client.fromHTML("<h1>fail</h1>");
      expect.unreachable("should have thrown");
    } catch (e) {
      expect(e).toBeInstanceOf(AuthenticationError);
      expect((e as AuthenticationError).message).toBe("Key expired");
      expect((e as AuthenticationError).statusCode).toBe(401);
    }
  });
});

// ---------------------------------------------------------------------------
// Auth header
// ---------------------------------------------------------------------------

describe("Auth header", () => {
  it("sends Bearer token", async () => {
    const mockFetch = vi.fn().mockResolvedValue(jsonResponse());
    const client = createClient(mockFetch);

    await client.fromHTML("<p>hi</p>");

    const headers = mockFetch.mock.calls[0]![1].headers;
    expect(headers.Authorization).toBe(`Bearer ${API_KEY}`);
    expect(headers["Content-Type"]).toBe("application/json");
  });
});
