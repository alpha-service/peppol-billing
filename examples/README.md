# Examples

Runnable scripts showing the library in use. From the repo root:

```bash
npm install
npx tsx examples/invoice.ts
npx tsx examples/inbound.ts
```

- **invoice.ts** — build a Peppol BIS 3.0 invoice and a credit note, print the UBL.
- **inbound.ts** — parse an inbound UBL document into a typed object.

In your own app, import from the package name instead of the relative path:

```ts
import { generateInvoice, parseUbl } from "peppol-bis-billing";
```
