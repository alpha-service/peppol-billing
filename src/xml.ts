/** Minimal, dependency-free XML helpers for UBL generation. */

/** Escape a value for safe inclusion in XML text or attribute content. */
export function escapeXml(value: unknown): string {
  if (value == null) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** Format a Date or ISO-ish string to a UBL date (YYYY-MM-DD), UTC. */
export function toUblDate(date: string | Date): string {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) {
    throw new RangeError(`Invalid date: ${String(date)}`);
  }
  return d.toISOString().split("T")[0]!;
}

/** Fixed 2-decimal money string (UBL amounts). */
export function money(amount: number): string {
  if (!Number.isFinite(amount)) {
    throw new RangeError(`Invalid amount: ${String(amount)}`);
  }
  return amount.toFixed(2);
}
