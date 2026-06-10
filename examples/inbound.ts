/**
 * Parse an inbound UBL document (as an Access Point webhook would deliver it)
 * into a typed object.
 * Run: npx tsx examples/inbound.ts
 */
import { generateInvoice, parseUbl } from "../src/index.js";

// In real life this XML arrives from your Peppol Access Point. Here we generate
// one so the example is self-contained.
const incomingXml = generateInvoice({
  number: "SUPPLIER-INV-42",
  issueDate: "2026-06-09",
  supplier: { name: "Acme Supplies", vatNumber: "BE0987654321" },
  customer: { name: "ALPHA & CO", vatNumber: "BE1028386674" },
  lines: [{ name: "Cement bag 25kg", quantity: 40, unitPrice: 6.2, vatRate: 21 }],
});

const result = parseUbl(incomingXml);

if (!result.ok) {
  console.error("Failed to parse:", result.error);
  process.exit(1);
}

const { kind, documentId, supplier, customer, totals, lines } = result.document;
console.log("Parsed inbound document:");
console.log({
  kind,
  documentId,
  supplier: supplier?.name,
  supplierVat: supplier?.vat,
  customer: customer?.name,
  currency: totals.currency,
  taxExclusive: totals.taxExclusive,
  taxInclusive: totals.taxInclusive,
  lineCount: lines.length,
});
