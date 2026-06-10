import { describe, expect, it } from "vitest";
import { generateInvoice } from "../src/generate-invoice.js";
import { parseUbl } from "../src/parse.js";
import type { InvoiceInput } from "../src/types.js";

const baseInvoice: InvoiceInput = {
  number: "INV-2026-001",
  issueDate: "2026-06-10",
  dueDate: "2026-07-10",
  currency: "EUR",
  supplier: {
    name: "ALPHA & CO",
    vatNumber: "BE1028386674",
    address: { street: "Ninoofsesteenweg 77", city: "Dilbeek", postalCode: "1700", country: "BE" },
  },
  customer: {
    name: "Client BVBA",
    vatNumber: "BE0123456789",
    address: { street: "Rue Test 1", city: "Brussels", postalCode: "1000", country: "BE" },
  },
  payment: { iban: "BE68539007547034", bic: "GKCCBEBB" },
  lines: [
    { name: "Carrelage 60x60", quantity: 10, unitPrice: 24.65, vatRate: 21, sku: "PL18805" },
    { name: "Robinet Mitigeur", quantity: 1, unitPrice: 85.5, vatRate: 21, sku: "SAN-003" },
  ],
};

describe("generateInvoice", () => {
  it("produces well-formed UBL parseable back to the same totals", () => {
    const xml = generateInvoice(baseInvoice);
    const result = parseUbl(xml);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const doc = result.document;
    expect(doc.kind).toBe("Invoice");
    expect(doc.documentId).toBe("INV-2026-001");
    expect(doc.currency).toBe("EUR");
    // 10*24.65 + 85.50 = 332.00 net; VAT 21% = 69.72; incl = 401.72
    expect(doc.totals.taxExclusive).toBeCloseTo(332.0, 2);
    expect(doc.totals.taxInclusive).toBeCloseTo(401.72, 2);
    expect(doc.lines).toHaveLength(2);
  });

  it("includes Peppol BIS 3.0 customization and profile ids", () => {
    const xml = generateInvoice(baseInvoice);
    expect(xml).toContain("urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0");
    expect(xml).toContain("<cbc:InvoiceTypeCode>380</cbc:InvoiceTypeCode>");
  });

  it("derives the supplier EndpointID from the Belgian VAT", () => {
    const xml = generateInvoice(baseInvoice);
    expect(xml).toContain('<cbc:EndpointID schemeID="0208">1028386674</cbc:EndpointID>');
  });

  it("escapes XML-significant characters in free text", () => {
    const xml = generateInvoice({
      ...baseInvoice,
      customer: { ...baseInvoice.customer, name: "Smith & Sons <Ltd>" },
    });
    expect(xml).toContain("Smith &amp; Sons &lt;Ltd&gt;");
    expect(xml).not.toContain("Smith & Sons <Ltd>");
  });

  it("applies a percent discount to the line net", () => {
    const xml = generateInvoice({
      ...baseInvoice,
      lines: [{ name: "X", quantity: 2, unitPrice: 100, vatRate: 21, discount: { type: "percent", value: 10 } }],
    });
    const result = parseUbl(xml);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.document.totals.taxExclusive).toBeCloseTo(180.0, 2);
  });

  it("derives a due date from payment terms when absent", () => {
    const xml = generateInvoice({ ...baseInvoice, dueDate: undefined, paymentTermsDays: 14 });
    expect(xml).toContain("<cbc:DueDate>2026-06-24</cbc:DueDate>");
  });

  it("throws on missing mandatory fields", () => {
    expect(() => generateInvoice({ ...baseInvoice, lines: [] })).toThrow(/at least one line/);
    expect(() => generateInvoice({ ...baseInvoice, number: "" })).toThrow(/number is required/);
  });

  it("honors a non-EUR currency", () => {
    const xml = generateInvoice({ ...baseInvoice, currency: "USD" });
    expect(xml).toContain("<cbc:DocumentCurrencyCode>USD</cbc:DocumentCurrencyCode>");
    expect(xml).toContain('currencyID="USD"');
  });
});
