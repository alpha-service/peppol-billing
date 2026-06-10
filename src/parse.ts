/**
 * UBL 2.1 parser for inbound Peppol BIS Billing 3.0 Invoice / CreditNote.
 * Normalizes XML into a JSON-safe, storage-ready shape.
 */

import { XMLParser, XMLValidator } from "fast-xml-parser";
import type { ParsedDocument, ParsedLine, ParsedParty, ParseResult } from "./types.js";

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  removeNSPrefix: true, // strip cbc:/cac: so we can read flat keys
  parseAttributeValue: false,
  parseTagValue: false, // keep "0123456789" as a string, not a number
  trimValues: true,
  isArray: (name) =>
    ["InvoiceLine", "CreditNoteLine", "TaxSubtotal", "AllowanceCharge", "AdditionalDocumentReference"].includes(name),
});

type Node = Record<string, unknown> | undefined;

const asNode = (v: unknown): Node => (v && typeof v === "object" ? (v as Record<string, unknown>) : undefined);

const safeStr = (v: unknown): string | null => {
  if (v == null) return null;
  if (typeof v === "object") {
    const text = (v as Record<string, unknown>)["#text"];
    return text == null ? null : String(text);
  }
  return String(v);
};

const safeNum = (v: unknown): number | null => {
  const s = safeStr(v);
  if (s == null) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
};

const attr = (v: unknown, name: string): string | null => {
  const node = asNode(v);
  const a = node?.[`@_${name}`];
  return a == null ? null : String(a);
};

function pickParty(partyNode: Node): ParsedParty | null {
  if (!partyNode) return null;
  const legal = asNode(partyNode.PartyLegalEntity) ?? {};
  const taxScheme = asNode(partyNode.PartyTaxScheme) ?? {};
  const addr = asNode(partyNode.PostalAddress) ?? {};
  const partyName = asNode(partyNode.PartyName);
  const endpoint = partyNode.EndpointID;
  const endpointScheme = attr(endpoint, "schemeID");
  const endpointValue = safeStr(endpoint);
  const country = asNode(addr.Country);
  const contact = asNode(partyNode.Contact);
  return {
    name: safeStr(legal.RegistrationName) ?? safeStr(partyName?.Name),
    vat: safeStr(taxScheme.CompanyID),
    participantId: endpointValue ? (endpointScheme ? `${endpointScheme}:${endpointValue}` : endpointValue) : null,
    address: {
      street: safeStr(addr.StreetName),
      city: safeStr(addr.CityName),
      postalCode: safeStr(addr.PostalZone),
      country: safeStr(country?.IdentificationCode),
    },
    contact: {
      name: safeStr(contact?.Name),
      email: safeStr(contact?.ElectronicMail),
      phone: safeStr(contact?.Telephone),
    },
  };
}

function pickLines(root: Record<string, unknown>, kind: "Invoice" | "CreditNote"): ParsedLine[] {
  const arr = kind === "CreditNote" ? root.CreditNoteLine : root.InvoiceLine;
  if (!Array.isArray(arr)) return [];
  return arr.map((raw): ParsedLine => {
    const line = asNode(raw) ?? {};
    const qtyNode = kind === "CreditNote" ? line.CreditedQuantity : line.InvoicedQuantity;
    const price = asNode(line.Price)?.PriceAmount;
    const item = asNode(line.Item) ?? {};
    const taxCat = asNode(item.ClassifiedTaxCategory) ?? {};
    const sellers = asNode(item.SellersItemIdentification);
    const standard = asNode(item.StandardItemIdentification);
    return {
      id: safeStr(line.ID),
      description: safeStr(item.Name) ?? safeStr(item.Description),
      quantity: safeNum(qtyNode),
      unit: attr(qtyNode, "unitCode"),
      unitPrice: safeNum(price),
      lineTotal: safeNum(line.LineExtensionAmount),
      vatPercent: safeNum(taxCat.Percent),
      vatCategory: safeStr(taxCat.ID),
      itemCode: safeStr(sellers?.ID) ?? safeStr(standard?.ID),
    };
  });
}

function detectKind(parsed: Record<string, unknown>): "Invoice" | "CreditNote" | null {
  if (parsed.Invoice) return "Invoice";
  if (parsed.CreditNote) return "CreditNote";
  return null;
}

/** Parse a UBL XML string into a normalized document. */
export function parseUbl(xmlString: string): ParseResult {
  if (!xmlString || typeof xmlString !== "string") {
    return { ok: false, error: "empty_xml" };
  }
  const valid = XMLValidator.validate(xmlString, { allowBooleanAttributes: true });
  if (valid !== true) {
    return { ok: false, error: `xml_parse_error: ${valid?.err?.msg ?? "invalid_xml"}` };
  }
  let parsed: Record<string, unknown>;
  try {
    parsed = parser.parse(xmlString) as Record<string, unknown>;
  } catch (err) {
    return { ok: false, error: `xml_parse_error: ${(err as Error).message}` };
  }
  const kind = detectKind(parsed);
  if (!kind) {
    return { ok: false, error: "not_invoice_or_creditnote" };
  }
  const root = asNode(parsed[kind]) ?? {};
  const supplierParty = asNode(asNode(root.AccountingSupplierParty)?.Party);
  const customerParty = asNode(asNode(root.AccountingCustomerParty)?.Party);
  const paymentMeansRaw = Array.isArray(root.PaymentMeans) ? root.PaymentMeans[0] : root.PaymentMeans;
  const paymentMeans = asNode(paymentMeansRaw);
  const legal = asNode(root.LegalMonetaryTotal) ?? {};
  const taxTotal = asNode(Array.isArray(root.TaxTotal) ? root.TaxTotal[0] : root.TaxTotal) ?? {};
  const account = asNode(paymentMeans?.PayeeFinancialAccount);
  const branch = asNode(account?.FinancialInstitutionBranch);
  const orderRef = asNode(root.OrderReference);

  const document: ParsedDocument = {
    kind,
    customizationId: safeStr(root.CustomizationID),
    profileId: safeStr(root.ProfileID),
    documentId: safeStr(root.ID),
    issueDate: safeStr(root.IssueDate),
    dueDate: safeStr(root.DueDate),
    currency: safeStr(root.DocumentCurrencyCode),
    buyerReference: safeStr(root.BuyerReference) ?? safeStr(orderRef?.ID),
    note: safeStr(root.Note),
    supplier: pickParty(supplierParty),
    customer: pickParty(customerParty),
    lines: pickLines(root, kind),
    totals: {
      currency: attr(legal.PayableAmount, "currencyID"),
      lineExtension: safeNum(legal.LineExtensionAmount),
      taxExclusive: safeNum(legal.TaxExclusiveAmount),
      taxInclusive: safeNum(legal.TaxInclusiveAmount),
      taxTotal: safeNum(taxTotal.TaxAmount),
      payable: safeNum(legal.PayableAmount),
    },
    payment: paymentMeans
      ? {
          meansCode: safeStr(paymentMeans.PaymentMeansCode),
          iban: safeStr(account?.ID),
          bic: safeStr(branch?.ID),
          reference: safeStr(paymentMeans.PaymentID),
        }
      : null,
  };

  return { ok: true, document, raw: parsed };
}
