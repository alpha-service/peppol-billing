# Contributing to peppol-billing

Thanks for helping make EU e-invoicing easier. Issues and PRs are welcome.

## High-value contributions

- **More EAS scheme derivations** — VAT → participant ID rules for other countries (currently Belgium `0208`)
- **Schematron / BIS validation** — wiring the official Peppol BIS Billing 3.0 rules
- **Edge cases** — allowances/charges at document level, prepaid amounts, rounding, exemption reason codes
- **Real-world UBL fixtures** — anonymized inbound documents that the parser should handle

## Development

```bash
npm install
npm test           # vitest
npm run typecheck  # tsc --noEmit
npm run build      # tsup
```

## Guidelines

- TypeScript strict mode; no `any` without justification.
- Every generator change must keep the **generate → parse round-trip** tests green, and add a test for the new behavior.
- Reference EN 16931 business-term IDs (BT-…/BG-…) in comments where relevant.
- Keep the library framework-agnostic and dependency-light. No access-point clients, no DB, no web framework in core.
- Conventional commit messages (`feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`).

## Reporting issues

Include a minimal input object (or UBL snippet) and the expected vs actual output. Redact real VAT numbers / IBANs.

## License

By contributing you agree your contributions are licensed under the MIT License.
