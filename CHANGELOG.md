# Changelog

All notable changes to this project are documented here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and this project adheres
to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-06-10

### Added

- `generateInvoice` — UBL 2.1 Invoice (type 380) conforming to Peppol BIS Billing 3.0.
- `generateCreditNote` — UBL 2.1 CreditNote (type 381) with `BillingReference` to the original invoice.
- `parseUbl` — parse inbound Invoice/CreditNote UBL into a normalized, JSON-safe shape.
- Participant-ID helpers: `belgianVatToParticipantId`, `parseParticipantId`, `resolveParticipant`, `normalizeBelgianEnterpriseNumber`, `isDerivedFromVat`.
- Per-line VAT grouping by `(category, rate)`, percent/fixed discounts, IBAN/BIC payment means, multi-currency support.
- Strict TypeScript types for all inputs/outputs, with EN 16931 business-term references.
- Dual ESM + CJS build with bundled `.d.ts`.

[Unreleased]: https://github.com/alpha-service/peppol-billing/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/alpha-service/peppol-billing/releases/tag/v0.1.0
