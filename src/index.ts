/**
 * peppol-billing — generate and parse Peppol BIS Billing 3.0 documents.
 *
 * @packageDocumentation
 */

export { generateInvoice } from "./generate-invoice.js";
export { generateCreditNote } from "./generate-credit-note.js";
export { parseUbl } from "./parse.js";
export {
  belgianVatToParticipantId,
  isDerivedFromVat,
  normalizeBelgianEnterpriseNumber,
  parseParticipantId,
  resolveParticipant,
} from "./participant-id.js";
export { CUSTOMIZATION_ID, PROFILE_ID } from "./ubl-common.js";
export { escapeXml, toUblDate } from "./xml.js";

export type {
  Address,
  Contact,
  CreditNoteInput,
  Discount,
  InvoiceInput,
  LineItem,
  ParsedDocument,
  ParsedLine,
  ParsedParty,
  ParsedTotals,
  ParseResult,
  ParticipantId,
  Party,
  Payment,
  SupplierParty,
} from "./types.js";
