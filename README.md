# html4pdf

Official JavaScript/TypeScript SDK for the [html4pdf](https://www.html4pdf.com) API — a simple, privacy-first HTML to PDF generation service.

## Installation

```bash
npm install html4pdf
```

## Quick Start

```ts
import { Html4Pdf } from "html4pdf";

const client = new Html4Pdf("your-api-key");
const result = await client.fromHTML("<h1>Hello World</h1>");
await result.save("hello.pdf"); // Node.js
// or: result.bytes              // Uint8Array in any runtime
```

## Features

- **Zero runtime dependencies** — uses native `fetch`
- **Full TypeScript types** — complete type definitions for all inputs, outputs, and templates
- **Works everywhere** — Node 18+, browsers, Cloudflare Workers, Deno, Bun
- **Three input modes** — raw HTML, public URL, or built-in templates (invoice, receipt, contract)
- **Two output formats** — Base64 JSON response or direct binary PDF
- **`result.save("file.pdf")`** — one-line file saving in Node.js
- **`result.bytes`** — raw `Uint8Array` in any runtime
- **`result.toBlob()`** — browser-friendly Blob output
- **Proper error hierarchy** — catch `AuthenticationError`, `InsufficientCreditsError`, etc.
- **Dual ESM + CJS** — works with `import` and `require()`

## Usage

### HTML to PDF

```ts
import { Html4Pdf } from "html4pdf";

const client = new Html4Pdf("your-api-key");

// Basic
const result = await client.fromHTML("<h1>Hello World</h1>");
await result.save("hello.pdf");

// With options
const result2 = await client.fromHTML("<h1>Styled PDF</h1>", {
  options: {
    format: "A4",
    landscape: true,
    printBackground: true,
    margins: { top: "1in", bottom: "1in" },
  },
});
await result2.save("styled.pdf");

// Binary response (skip Base64 overhead)
const result3 = await client.fromHTML("<h1>Fast</h1>", {
  responseFormat: "binary",
});
await result3.save("fast.pdf");
```

### URL to PDF

```ts
// URL conversion uses webhook delivery and costs 2 credits
const result = await client.fromURL("https://example.com");
```

### Invoice Template

```ts
import { Html4Pdf } from "html4pdf";
import type { InvoiceTemplateRequest } from "html4pdf";

const client = new Html4Pdf("your-api-key");

const result = await client.fromTemplate({
  type: "invoice",
  data: {
    company: {
      name: "Acme Corp",
      email: "billing@acme.com",
    },
    client: {
      name: "Client LLC",
      email: "client@example.com",
    },
    invoice: {
      number: "INV-001",
      date: "2026-01-15",
      dueDate: "2026-02-15",
    },
    items: [
      { description: "Web Development", quantity: 40, rate: 150, amount: 6000 },
      { description: "Design", quantity: 10, rate: 120, amount: 1200 },
    ],
    subtotal: 7200,
    tax: 648,
    total: 7848,
    notes: "Payment due within 30 days.",
  },
  theme: { primaryColor: "#2563eb" },
});

await result.save("invoice.pdf");
```

### Receipt Template

```ts
const result = await client.fromTemplate({
  type: "receipt",
  data: {
    business: {
      name: "Coffee Shop",
    },
    receipt: {
      number: "R-1042",
      date: "2026-03-15",
    },
    items: [
      { name: "Latte", price: 4.5, quantity: 2, total: 9.0 },
      { name: "Croissant", price: 3.0, quantity: 1, total: 3.0 },
    ],
    subtotal: 12.0,
    tax: 0.96,
    total: 12.96,
    paymentMethod: "Credit Card",
  },
  theme: { primaryColor: "#16a34a" },
});

await result.save("receipt.pdf");
```

### Contract Template

```ts
const result = await client.fromTemplate({
  type: "contract",
  data: {
    title: "Service Agreement",
    date: "2026-06-01",
    parties: [
      { name: "Acme Corp", title: "Provider", company: "Acme Corp" },
      { name: "Client LLC", title: "Client", company: "Client LLC" },
    ],
    terms: [
      { title: "Scope of Work", content: "Provider will deliver..." },
      { title: "Payment Terms", content: "Client will pay..." },
    ],
    signatures: [
      { name: "Jane Doe", title: "CEO", date: "2026-06-01" },
      { name: "John Smith", title: "CTO", date: "2026-06-01" },
    ],
  },
  theme: { primaryColor: "#475569" },
});

await result.save("contract.pdf");
```

### Webhook Delivery

```ts
// Force async webhook delivery for HTML
const result = await client.fromHTML("<h1>Hello</h1>", { webhook: true });

// URL conversion always uses webhooks
const result2 = await client.fromURL("https://example.com");
```

### Browser Usage

```ts
import { Html4Pdf } from "html4pdf";

const client = new Html4Pdf("your-api-key");
const result = await client.fromHTML("<h1>Hello</h1>");

// Get Uint8Array
const bytes = result.bytes;

// Get Blob for download
const blob = result.toBlob();
const url = URL.createObjectURL(blob);
const a = document.createElement("a");
a.href = url;
a.download = "document.pdf";
a.click();
```

### CommonJS

```js
const { Html4Pdf } = require("html4pdf");

const client = new Html4Pdf("your-api-key");
// ... same API
```

## Error Handling

```ts
import {
  Html4Pdf,
  Html4PdfError,
  AuthenticationError,
  InsufficientCreditsError,
  InvalidRequestError,
  RateLimitError,
  GenerationError,
} from "html4pdf";

const client = new Html4Pdf("your-api-key");

try {
  const result = await client.fromHTML("<h1>Hello</h1>");
  await result.save("output.pdf");
} catch (e) {
  if (e instanceof AuthenticationError) {
    console.error("Invalid API key");
  } else if (e instanceof InsufficientCreditsError) {
    console.error("Buy more credits at html4pdf.com");
  } else if (e instanceof InvalidRequestError) {
    console.error("Bad request:", e.message);
  } else if (e instanceof RateLimitError) {
    console.error("Slow down — rate limit exceeded");
  } else if (e instanceof GenerationError) {
    console.error("Server failed to generate PDF");
  } else if (e instanceof Html4PdfError) {
    console.error(`Unexpected error (HTTP ${e.statusCode}): ${e.message}`);
  }
}
```

## PDFResult Properties

```ts
const result = await client.fromHTML("<h1>Hello</h1>");

result.bytes;              // Uint8Array — raw PDF bytes
result.size;               // number — size in bytes
result.creditsRemaining;   // number | undefined
result.metadata;           // { fileSize?, processingTime?, source?, format? }
await result.save("f.pdf"); // Node.js only — writes to file
result.toBlob();           // Blob — for browser downloads
```

## API Reference

### `new Html4Pdf(apiKey, options?)`

| Option | Type | Default | Description |
|---|---|---|---|
| `baseUrl` | `string` | `https://api.html4pdf.com` | API base URL |
| `timeout` | `number` | `60000` | Request timeout in ms |
| `fetch` | `typeof fetch` | `globalThis.fetch` | Custom fetch implementation |

### Methods

| Method | Description |
|---|---|
| `fromHTML(html, options?)` | Convert raw HTML to PDF |
| `fromURL(url, options?)` | Convert a public URL to PDF |
| `fromTemplate(template, options?)` | Generate PDF from a template |
| `generate(request)` | Low-level method accepting any `GenerateRequest` |

### PDFOptions

| Field | Type | Description |
|---|---|---|
| `format` | `"A3" \| "A4" \| "A5" \| "Letter" \| "Legal" \| "Tabloid"` | Page size |
| `landscape` | `boolean` | Landscape orientation |
| `printBackground` | `boolean` | Include background graphics |
| `scale` | `number` | Rendering scale (0.1–2.0) |
| `width` / `height` | `string` | Custom dimensions (e.g. `"210mm"`) |
| `margins` | `Margins` | `{ top?, right?, bottom?, left? }` |
| `waitForSelector` | `string` | CSS selector to wait for before rendering |
| `timeout` | `number` | Max wait time in ms |

## Runtime Compatibility

| Runtime | Version | Status |
|---|---|---|
| Node.js | 18+ | Full support (including `result.save()`) |
| Browsers | Modern | Full support (use `result.bytes` / `result.toBlob()`) |
| Cloudflare Workers | - | Full support |
| Deno | 1.28+ | Full support |
| Bun | 1.0+ | Full support |

## Credits

| Operation | Cost |
|---|---|
| HTML (sync) | 1 credit |
| HTML (webhook) | 2 credits |
| URL conversion | 2 credits |
| Templates | Same as HTML |

New accounts get **10 free credits**. Credits never expire.

## Links

- [html4pdf Documentation](https://www.html4pdf.com/docs)
- [API Reference](https://www.html4pdf.com/docs/api-reference)
- [GitHub](https://github.com/yorubadeveloper/html4pdf-js)

## License

MIT
