/** ISO date string or Date → `YYYY-MM-DD` for `<input type="date" />` */
export function toDateInputValue(iso: string | Date | null | undefined): string {
  if (iso == null) return '';
  if (typeof iso === 'string') return iso.slice(0, 10);
  try {
    return iso.toISOString().slice(0, 10);
  } catch {
    return '';
  }
}

/** Age in full years from a `YYYY-MM-DD` string (UTC noon anchor). */
export function ageFromDateInput(dateStr: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const birth = new Date(`${dateStr}T12:00:00.000Z`);
  if (Number.isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getUTCFullYear() - birth.getUTCFullYear();
  const m = today.getUTCMonth() - birth.getUTCMonth();
  if (m < 0 || (m === 0 && today.getUTCDate() < birth.getUTCDate())) {
    age -= 1;
  }
  return age >= 0 ? age : null;
}
