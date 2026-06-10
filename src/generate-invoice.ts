/** Generate a Peppol BIS Billing 3.0 UBL 2.1 Invoice (type code 380). */

import type { InvoiceInput } from "./types.js";
import { escapeXml, toUblDate } from "./xml.js";
import {
  CUSTOMIZATION_ID,
  PROFILE_ID,
  customerPartyXml,
  legalMonetaryTotalXml,
  lineXml,
  paymentMeansXml,
  resolveDueDate,
  supplierPartyXml,
  taxTotalXml,
  vatGroups,
} from "./ubl-common.js";

function assertValid(input: InvoiceInput): void {
  if (!input.number) throw new Error("Invoice number is required (BT-1).");
  if (!input.supplier?.name) throw new Error("Supplier name is required (BT-27).");
  if (!input.customer?.name) throw new Error("Customer name is required (BT-44).");
  if (!input.lines?.length) throw new Error("Invoice must have at least one line.");
}

/**
 * Build a UBL 2.1 Invoice XML string conforming to Peppol BIS Billing 3.0.
 * @throws Error on missing mandatory fields or invalid dates/amounts.
 */
export function generateInvoice(input: InvoiceInput): string {
  assertValid(input);
  const currency = input.currency || "EUR";
  const issueDate = toUblDate(input.issueDate);
  const dueDate = toUblDate(resolveDueDate(input));
  const groups = vatGroups(input.lines);

  const lines = input.lines
    .map((item, idx) => lineXml(item, idx, currency, "InvoicedQuantity", "InvoiceLine"))
    .join("\n  ");

  return `<?xml version="1.0" encoding="UTF-8"?>
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"
         xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"
         xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
  <cbc:CustomizationID>${CUSTOMIZATION_ID}</cbc:CustomizationID>
  <cbc:ProfileID>${PROFILE_ID}</cbc:ProfileID>
  <cbc:ID>${escapeXml(input.number)}</cbc:ID>
  <cbc:IssueDate>${issueDate}</cbc:IssueDate>
  <cbc:DueDate>${dueDate}</cbc:DueDate>
  <cbc:InvoiceTypeCode>380</cbc:InvoiceTypeCode>
  ${input.note ? `<cbc:Note>${escapeXml(input.note)}</cbc:Note>` : ""}
  <cbc:DocumentCurrencyCode>${currency}</cbc:DocumentCurrencyCode>
  ${input.buyerReference ? `<cbc:BuyerReference>${escapeXml(input.buyerReference)}</cbc:BuyerReference>` : ""}
  ${supplierPartyXml(input.supplier)}
  ${customerPartyXml(input.customer)}
  ${paymentMeansXml(input.payment)}
  ${taxTotalXml(groups, currency)}
  ${legalMonetaryTotalXml(groups, currency)}
  ${lines}
</Invoice>`;
}
