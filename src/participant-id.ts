/**
 * Peppol participant identifier helpers.
 *
 * A participant ID has the canonical form `scheme:value`, where `scheme` is an
 * Electronic Address Scheme (EAS) code. Belgium's enterprise-number scheme
 * `0208` (CBE/BCE/KBO) has a well-defined derivation from a VAT number and is
 * supported first-class. For other countries, pass an explicit `participantId`.
 */

import type { ParticipantId, Party } from "./types.js";

const BELGIUM_SCHEME = "0208";

/**
 * Normalize a Belgian VAT number to the 10-digit CBE form expected by scheme
 * 0208: no `BE` prefix, no dots or spaces, left-padded to 10 digits.
 * Returns "" when the input is not a valid Belgian enterprise number.
 */
export function normalizeBelgianEnterpriseNumber(rawVat: string | undefined | null): string {
  if (!rawVat) return "";
  const cleaned = String(rawVat).replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  const stripped = cleaned.startsWith("BE") ? cleaned.slice(2) : cleaned;
  if (!/^\d+$/.test(stripped)) return "";
  if (stripped.length === 9) return `0${stripped}`;
  if (stripped.length === 10) return stripped;
  return "";
}

/** Derive a Belgian participant ID (`0208:NNNNNNNNNN`) from a VAT number. */
export function belgianVatToParticipantId(rawVat: string | undefined | null): string {
  const digits = normalizeBelgianEnterpriseNumber(rawVat);
  return digits ? `${BELGIUM_SCHEME}:${digits}` : "";
}

/** Parse a `scheme:value` string into its parts, or null if malformed. */
export function parseParticipantId(participantId: string | undefined | null): ParticipantId | null {
  if (!participantId) return null;
  const match = String(participantId).match(/^(\d{4}):(.+)$/);
  if (!match) return null;
  return { scheme: match[1]!, value: match[2]! };
}

/**
 * Resolve the canonical participant for a party.
 * Order: explicit `participantId` → derived from Belgian `vatNumber`.
 * Returns null when no identifier can be resolved.
 */
export function resolveParticipant(party: Pick<Party, "participantId" | "vatNumber">): ParticipantId | null {
  const direct = parseParticipantId(party.participantId);
  if (direct) return direct;
  return parseParticipantId(belgianVatToParticipantId(party.vatNumber));
}

/** True when `participantId` equals the value auto-derived from `vatNumber`. */
export function isDerivedFromVat(
  participantId: string | undefined | null,
  vatNumber: string | undefined | null,
): boolean {
  if (!participantId) return true;
  const expected = belgianVatToParticipantId(vatNumber);
  return Boolean(expected) && participantId === expected;
}
