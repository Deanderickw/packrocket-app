// US phone numbers, typed and shown as (251) 123-4567 and saved as +12511234567.
const digitsOf = (v: string) => { const d = v.replace(/\D/g, ''); return (d.length === 11 && d[0] === '1' ? d.slice(1) : d).slice(0, 10); };

// Formats as the person types. `before` is the value before this keystroke, so deleting a
// bracket, space or dash removes the digit in front of it instead of getting stuck.
export function formatPhone(next: string, before = ''): string {
  let d = digitsOf(next);
  if (next.length < before.length && d === digitsOf(before)) d = d.slice(0, -1);
  if (!d) return '';
  if (d.length < 4) return `(${d}`;
  if (d.length < 7) return `(${d.slice(0, 3)}) ${d.slice(3)}`;
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
}
export const phoneDigits = (v: string) => digitsOf(v);
export const phoneOk = (v: string) => digitsOf(v).length === 10;
export const toE164 = (v: string) => (phoneOk(v) ? '+1' + digitsOf(v) : '');
// For showing a saved number, whatever shape it was saved in.
export const showPhone = (v?: string | null) => (v && digitsOf(v).length === 10 ? formatPhone(v) : v ?? '');
