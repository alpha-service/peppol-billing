/** Generate a Peppol BIS Billing 3.0 UBL 2.1 CreditNote (type code 381). */

import type { CreditNoteInput } from "./types.js";
import { escapeXml, toUblDate } from "./xml.js";
import {
  CUSTOMIZATION_ID,
  PROFILE_ID,
  customerPartyXml,
  legalMonetaryTotalXml,
  lineXml,
  paymentMeansXml,
  supplierPartyXml,
  taxTotalXml,
  vatGroups,
} from "./ubl-common.js";

function assertValid(input: CreditNoteInput): void {
  if (!input.number) throw new Error("Credit note number is required (BT-1).");
  if (!input.supplier?.name) throw new Error("Supplier name is required (BT-27).");
  if (!input.customer?.name) throw new Error("Customer name is required (BT-44).");
  if (!input.lines?.length) throw new Error("Credit note must have at least one line.");
}

function billingReferenceXml(original: CreditNoteInput["originalInvoice"]): string {
  if (!original?.number) return "";
  const date = original.issueDate ? `<cbc:IssueDate>${toUblDate(original.issueDate)}</cbc:IssueDate>` : "";
  return `<cac:BillingReference>
    <cac:InvoiceDocumentReference>
      <cbc:ID>${escapeXml(original.number)}</cbc:ID>
      ${date}
    </cac:InvoiceDocumentReference>
  </cac:BillingReference>`;
}

/**
 * Build a UBL 2.1 CreditNote XML string conforming to Peppol BIS Billing 3.0.
 * @throws Error on missing mandatory fields or invalid dates/amounts.
 */
export function generateCreditNote(input: CreditNoteInput): string {
  assertValid(input);
  const currency = input.currency || "EUR";
  const issueDate = toUblDate(input.issueDate);
  const groups = vatGroups(input.lines);

  const lines = input.lines
    .map((item, idx) => lineXml(item, idx, currency, "CreditedQuantity", "CreditNoteLine"))
    .join("\n  ");

  return `<?xml version="1.0" encoding="UTF-8"?>
<CreditNote xmlns="urn:oasis:names:specification:ubl:schema:xsd:CreditNote-2"
            xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"
            xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
  <cbc:CustomizationID>${CUSTOMIZATION_ID}</cbc:CustomizationID>
  <cbc:ProfileID>${PROFILE_ID}</cbc:ProfileID>
  <cbc:ID>${escapeXml(input.number)}</cbc:ID>
  <cbc:IssueDate>${issueDate}</cbc:IssueDate>
  <cbc:CreditNoteTypeCode>381</cbc:CreditNoteTypeCode>
  ${input.note ? `<cbc:Note>${escapeXml(input.note)}</cbc:Note>` : ""}
  <cbc:DocumentCurrencyCode>${currency}</cbc:DocumentCurrencyCode>
  ${input.buyerReference ? `<cbc:BuyerReference>${escapeXml(input.buyerReference)}</cbc:BuyerReference>` : ""}
  ${billingReferenceXml(input.originalInvoice)}
  ${supplierPartyXml(input.supplier)}
  ${customerPartyXml(input.customer)}
  ${paymentMeansXml(input.payment)}
  ${taxTotalXml(groups, currency)}
  ${legalMonetaryTotalXml(groups, currency)}
  ${lines}
</CreditNote>`;
}
