/**
 * Public input/output types for Peppol BIS Billing 3.0 documents.
 *
 * These are deliberately decoupled from any storage model — map your own
 * records onto these shapes at the boundary.
 */

export interface Address {
  street?: string;
  buildingNumber?: string;
  city?: string;
  postalCode?: string;
  /** ISO 3166-1 alpha-2 country code, e.g. "BE". Defaults to "BE" when omitted. */
  country?: string;
}

export interface Contact {
  name?: string;
  email?: string;
  phone?: string;
}

export interface Party {
  /** Legal/display name (BT-27 / BT-44). */
  name: string;
  /**
   * Peppol participant identifier in canonical `scheme:value` form,
   * e.g. "0208:1028386674". If omitted, it is derived from `vatNumber`
   * when a derivation rule exists for the country (Belgium today).
   */
  participantId?: string;
  /** VAT number, any common form ("BE 1028.386.674", "BE1028386674"). */
  vatNumber?: string;
  address?: Address;
  contact?: Contact;
}

export interface SupplierParty extends Party {
  /** Registration name if different from `name` (BT-27). Defaults to `name`. */
  registrationName?: string;
}

export interface Discount {
  type: "percent" | "fixed";
  /** For "percent": 0–100. For "fixed": absolute amount per unit. */
  value: number;
}

export interface LineItem {
  /** Item name (BT-153). */
  name: string;
  quantity: number;
  /** Net unit price, excluding VAT (BT-146). */
  unitPrice: number;
  /** VAT rate as a percentage, e.g. 21 for 21%. */
  vatRate: number;
  /** Seller's item identifier (BT-155). */
  sku?: string;
  /** UN/ECE Rec 20 unit code (BT-130). Defaults to "C62" (one/piece). */
  unitCode?: string;
  /** UNCL5305 VAT category code (BT-151). Defaults to "S" (standard rate). */
  vatCategory?: string;
  discount?: Discount;
}

export interface Payment {
  /** UNCL4461 payment means code (BT-81). Defaults to "30" (credit transfer). */
  meansCode?: string;
  /** Creditor account IBAN (BT-84). */
  iban?: string;
  /** Creditor bank BIC (BT-86). */
  bic?: string;
  /** Remittance / structured payment reference (BT-83). */
  reference?: string;
}

export interface InvoiceInput {
  /** Invoice number (BT-1). */
  number: string;
  /** Issue date (BT-2). Date or ISO string; only the date part is used. */
  issueDate: string | Date;
  /** Due date (BT-9). If omitted, derived from issueDate + paymentTermsDays. */
  dueDate?: string | Date;
  /** Days added to issueDate when dueDate is absent. Defaults to 30. */
  paymentTermsDays?: number;
  /** ISO 4217 currency code (BT-5). Defaults to "EUR". */
  currency?: string;
  supplier: SupplierParty;
  customer: Party;
  lines: LineItem[];
  /** Free-text note (BT-22). */
  note?: string;
  /** Buyer reference / purchase order owner reference (BT-10). */
  buyerReference?: string;
  payment?: Payment;
}

export interface CreditNoteInput extends InvoiceInput {
  /** The invoice this credit note corrects (BG-3). */
  originalInvoice?: {
    number: string;
    issueDate?: string | Date;
  };
}

export interface ParticipantId {
  /** Electronic Address Scheme (EAS) code, e.g. "0208". */
  scheme: string;
  /** Identifier value within the scheme. */
  value: string;
}

export interface ParsedParty {
  name: string | null;
  vat: string | null;
  participantId: string | null;
  address: {
    street: string | null;
    city: string | null;
    postalCode: string | null;
    country: string | null;
  };
  contact: {
    name: string | null;
    email: string | null;
    phone: string | null;
  };
}

export interface ParsedLine {
  id: string | null;
  description: string | null;
  quantity: number | null;
  unit: string | null;
  unitPrice: number | null;
  lineTotal: number | null;
  vatPercent: number | null;
  vatCategory: string | null;
  itemCode: string | null;
}

export interface ParsedTotals {
  currency: string | null;
  lineExtension: number | null;
  taxExclusive: number | null;
  taxInclusive: number | null;
  taxTotal: number | null;
  payable: number | null;
}

export interface ParsedDocument {
  kind: "Invoice" | "CreditNote";
  customizationId: string | null;
  profileId: string | null;
  documentId: string | null;
  issueDate: string | null;
  dueDate: string | null;
  currency: string | null;
  buyerReference: string | null;
  note: string | null;
  supplier: ParsedParty | null;
  customer: ParsedParty | null;
  lines: ParsedLine[];
  totals: ParsedTotals;
  payment: {
    meansCode: string | null;
    iban: string | null;
    bic: string | null;
    reference: string | null;
  } | null;
}

export type ParseResult =
  | { ok: true; document: ParsedDocument; raw: unknown }
  | { ok: false; error: string };
