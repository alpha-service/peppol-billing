import { describe, expect, it } from "vitest";
import { generateCreditNote } from "../src/generate-credit-note.js";
import { parseUbl } from "../src/parse.js";
import type { CreditNoteInput } from "../src/types.js";

const creditNote: CreditNoteInput = {
  number: "CN-2026-001",
  issueDate: "2026-06-12",
  currency: "EUR",
  originalInvoice: { number: "INV-2026-001", issueDate: "2026-06-10" },
  supplier: { name: "ALPHA & CO", vatNumber: "BE1028386674" },
  customer: { name: "Client BVBA", vatNumber: "BE0123456789" },
  lines: [{ name: "Carrelage 60x60", quantity: 2, unitPrice: 24.65, vatRate: 21 }],
};

describe("generateCreditNote", () => {
  it("produces well-formed UBL CreditNote", () => {
    const xml = generateCreditNote(creditNote);
    const result = parseUbl(xml);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.document.kind).toBe("CreditNote");
    // 2 * 24.65 = 49.30 net; VAT 21% = 10.35; incl = 59.65
    expect(result.document.totals.taxExclusive).toBeCloseTo(49.3, 2);
    expect(result.document.totals.taxInclusive).toBeCloseTo(59.65, 2);
  });

  it("uses CreditNote type code 381 and CreditedQuantity", () => {
    const xml = generateCreditNote(creditNote);
    expect(xml).toContain("<cbc:CreditNoteTypeCode>381</cbc:CreditNoteTypeCode>");
    expect(xml).toContain("<cbc:CreditedQuantity");
  });

  it("references the original invoice via BillingReference", () => {
    const xml = generateCreditNote(creditNote);
    expect(xml).toContain("<cac:BillingReference>");
    expect(xml).toContain("<cbc:ID>INV-2026-001</cbc:ID>");
  });
});
