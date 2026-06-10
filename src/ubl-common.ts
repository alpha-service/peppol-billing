/** Shared UBL building blocks used by both invoice and credit-note generators. */

import type { LineItem, Party, Payment, SupplierParty } from "./types.js";
import { resolveParticipant } from "./participant-id.js";
import { escapeXml, money } from "./xml.js";

export const CUSTOMIZATION_ID =
  "urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0";
export const PROFILE_ID = "urn:fdc:peppol.eu:2017:poacc:billing:01:1.0";

const DEFAULT_UNIT_CODE = "C62";
const DEFAULT_VAT_CATEGORY = "S";
const DEFAULT_PAYMENT_MEANS = "30";

/** Net line amount after discount (excl. VAT). */
export function lineNet(item: LineItem): number {
  const qty = item.quantity || 0;
  const unitPrice = item.unitPrice || 0;
  if (item.discount) {
    if (item.discount.type === "percent") {
      return qty * unitPrice * (1 - item.discount.value / 100);
    }
    return qty * unitPrice - item.discount.value * qty;
  }
  return qty * unitPrice;
}

export interface VatGroup {
  rate: number;
  category: string;
  base: number;
  vat: number;
}

/** Aggregate line nets and VAT by (rate, category). */
export function vatGroups(lines: LineItem[]): VatGroup[] {
  const groups = new Map<string, VatGroup>();
  for (const item of lines) {
    const rate = item.vatRate ?? 0;
    const category = item.vatCategory || DEFAULT_VAT_CATEGORY;
    const key = `${category}:${rate}`;
    const net = lineNet(item);
    const existing = groups.get(key);
    if (existing) {
      existing.base += net;
      existing.vat += (net * rate) / 100;
    } else {
      groups.set(key, { rate, category, base: net, vat: (net * rate) / 100 });
    }
  }
  return [...groups.values()];
}

function endpointId(party: Pick<Party, "participantId" | "vatNumber">): string {
  const p = resolveParticipant(party);
  if (!p) return "";
  return `<cbc:EndpointID schemeID="${escapeXml(p.scheme)}">${escapeXml(p.value)}</cbc:EndpointID>`;
}

function postalAddress(party: Party): string {
  const a = party.address ?? {};
  return `<cac:PostalAddress>
        ${a.street ? `<cbc:StreetName>${escapeXml(a.street)}</cbc:StreetName>` : ""}
        ${a.buildingNumber ? `<cbc:BuildingNumber>${escapeXml(a.buildingNumber)}</cbc:BuildingNumber>` : ""}
        ${a.city ? `<cbc:CityName>${escapeXml(a.city)}</cbc:CityName>` : ""}
        ${a.postalCode ? `<cbc:PostalZone>${escapeXml(a.postalCode)}</cbc:PostalZone>` : ""}
        <cac:Country>
          <cbc:IdentificationCode>${escapeXml(a.country || "BE")}</cbc:IdentificationCode>
        </cac:Country>
      </cac:PostalAddress>`;
}

function taxScheme(vatNumber: string | undefined): string {
  if (!vatNumber) return "";
  return `<cac:PartyTaxScheme>
        <cbc:CompanyID>${escapeXml(vatNumber.replace(/\s/g, ""))}</cbc:CompanyID>
        <cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme>
      </cac:PartyTaxScheme>`;
}

export function supplierPartyXml(supplier: SupplierParty): string {
  const regName = supplier.registrationName || supplier.name;
  return `<cac:AccountingSupplierParty>
    <cac:Party>
      ${endpointId(supplier)}
      <cac:PartyName>
        <cbc:Name>${escapeXml(supplier.name)}</cbc:Name>
      </cac:PartyName>
      ${postalAddress(supplier)}
      ${taxScheme(supplier.vatNumber)}
      <cac:PartyLegalEntity>
        <cbc:RegistrationName>${escapeXml(regName)}</cbc:RegistrationName>
      </cac:PartyLegalEntity>
    </cac:Party>
  </cac:AccountingSupplierParty>`;
}

export function customerPartyXml(customer: Party): string {
  return `<cac:AccountingCustomerParty>
    <cac:Party>
      ${endpointId(customer)}
      <cac:PartyName>
        <cbc:Name>${escapeXml(customer.name)}</cbc:Name>
      </cac:PartyName>
      ${postalAddress(customer)}
      ${taxScheme(customer.vatNumber)}
      <cac:PartyLegalEntity>
        <cbc:RegistrationName>${escapeXml(customer.name)}</cbc:RegistrationName>
      </cac:PartyLegalEntity>
    </cac:Party>
  </cac:AccountingCustomerParty>`;
}

export function paymentMeansXml(payment: Payment | undefined): string {
  if (!payment) return "";
  const code = payment.meansCode || DEFAULT_PAYMENT_MEANS;
  const account = payment.iban
    ? `<cac:PayeeFinancialAccount>
      <cbc:ID>${escapeXml(payment.iban.replace(/\s/g, ""))}</cbc:ID>
      ${payment.bic ? `<cac:FinancialInstitutionBranch><cbc:ID>${escapeXml(payment.bic)}</cbc:ID></cac:FinancialInstitutionBranch>` : ""}
    </cac:PayeeFinancialAccount>`
    : "";
  return `<cac:PaymentMeans>
    <cbc:PaymentMeansCode>${escapeXml(code)}</cbc:PaymentMeansCode>
    ${payment.reference ? `<cbc:PaymentID>${escapeXml(payment.reference)}</cbc:PaymentID>` : ""}
    ${account}
  </cac:PaymentMeans>`;
}

export function taxTotalXml(groups: VatGroup[], currency: string): string {
  const totalVat = groups.reduce((s, g) => s + g.vat, 0);
  const subtotals = groups
    .map(
      (g) => `<cac:TaxSubtotal>
      <cbc:TaxableAmount currencyID="${currency}">${money(g.base)}</cbc:TaxableAmount>
      <cbc:TaxAmount currencyID="${currency}">${money(g.vat)}</cbc:TaxAmount>
      <cac:TaxCategory>
        <cbc:ID>${escapeXml(g.category)}</cbc:ID>
        <cbc:Percent>${g.rate}</cbc:Percent>
        <cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme>
      </cac:TaxCategory>
    </cac:TaxSubtotal>`,
    )
    .join("");
  return `<cac:TaxTotal>
    <cbc:TaxAmount currencyID="${currency}">${money(totalVat)}</cbc:TaxAmount>
    ${subtotals}
  </cac:TaxTotal>`;
}

export function legalMonetaryTotalXml(groups: VatGroup[], currency: string): string {
  const totalExcl = groups.reduce((s, g) => s + g.base, 0);
  const totalVat = groups.reduce((s, g) => s + g.vat, 0);
  const totalIncl = totalExcl + totalVat;
  return `<cac:LegalMonetaryTotal>
    <cbc:LineExtensionAmount currencyID="${currency}">${money(totalExcl)}</cbc:LineExtensionAmount>
    <cbc:TaxExclusiveAmount currencyID="${currency}">${money(totalExcl)}</cbc:TaxExclusiveAmount>
    <cbc:TaxInclusiveAmount currencyID="${currency}">${money(totalIncl)}</cbc:TaxInclusiveAmount>
    <cbc:PayableAmount currencyID="${currency}">${money(totalIncl)}</cbc:PayableAmount>
  </cac:LegalMonetaryTotal>`;
}

/**
 * Render a single invoice/credit-note line. The quantity element name differs
 * between document kinds (InvoicedQuantity vs CreditedQuantity).
 */
export function lineXml(item: LineItem, index: number, currency: string, quantityTag: string, lineTag: string): string {
  const unitCode = item.unitCode || DEFAULT_UNIT_CODE;
  const category = item.vatCategory || DEFAULT_VAT_CATEGORY;
  return `<cac:${lineTag}>
    <cbc:ID>${index + 1}</cbc:ID>
    <cbc:${quantityTag} unitCode="${escapeXml(unitCode)}">${item.quantity}</cbc:${quantityTag}>
    <cbc:LineExtensionAmount currencyID="${currency}">${money(lineNet(item))}</cbc:LineExtensionAmount>
    <cac:Item>
      <cbc:Name>${escapeXml(item.name)}</cbc:Name>
      ${item.sku ? `<cac:SellersItemIdentification><cbc:ID>${escapeXml(item.sku)}</cbc:ID></cac:SellersItemIdentification>` : ""}
      <cac:ClassifiedTaxCategory>
        <cbc:ID>${escapeXml(category)}</cbc:ID>
        <cbc:Percent>${item.vatRate}</cbc:Percent>
        <cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme>
      </cac:ClassifiedTaxCategory>
    </cac:Item>
    <cac:Price>
      <cbc:PriceAmount currencyID="${currency}">${money(item.unitPrice || 0)}</cbc:PriceAmount>
    </cac:Price>
  </cac:${lineTag}>`;
}

export function resolveDueDate(input: {
  issueDate: string | Date;
  dueDate?: string | Date;
  paymentTermsDays?: number;
}): string | Date {
  if (input.dueDate) return input.dueDate;
  const issue = input.issueDate instanceof Date ? input.issueDate : new Date(input.issueDate);
  const days = input.paymentTermsDays ?? 30;
  return new Date(issue.getTime() + days * 86_400_000);
}
