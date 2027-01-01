import type { Mover, OtherItem } from './types';
export type Item = { id: string; name: string; note: string; room: string; art: string; volume: number };
// Volumes are cubic feet on a 16 ft truck of about 800 cubic feet.
export const ITEMS: Item[] = [
  { id: 'sofa', name: 'Sofa, 3-seat', note: 'Two people, heavy', room: 'Living room', art: 'it-sofa', volume: 90 },
  { id: 'chair', name: 'Armchair', note: '', room: 'Living room', art: 'it-chair', volume: 45 },
  { id: 'tv', name: 'TV', note: 'Fragile', room: 'Living room', art: 'it-tv', volume: 15 },
  { id: 'lamp', name: 'Floor lamp', note: 'Shade packs separately', room: 'Living room', art: 'it-lamp', volume: 10 },
  { id: 'shelf', name: 'Bookshelf', note: '', room: 'Living room', art: 'it-shelf', volume: 45 },
  { id: 'plant', name: 'Large plant', note: 'Keep it warm', room: 'Living room', art: 'it-plant', volume: 15 },
  { id: 'piano', name: 'Upright piano', note: 'Needs a specialist', room: 'Living room', art: 'it-piano', volume: 70 },
  { id: 'bed', name: 'Bed', note: 'Frame and mattress', room: 'Bedroom', art: 'it-bed', volume: 75 },
  { id: 'dresser', name: 'Dresser', note: 'Empty the drawers', room: 'Bedroom', art: 'it-dresser', volume: 45 },
  { id: 'desk', name: 'Desk', note: '', room: 'Bedroom', art: 'it-desk', volume: 50 },
  { id: 'bike', name: 'Bike', note: '', room: 'Bedroom', art: 'it-bike', volume: 25 },
  { id: 'box', name: 'Packed boxes', note: 'Medium size', room: 'Boxes', art: 'it-box', volume: 4.5 },
];
// Cubic feet for a typed-in item, by the size the customer picked.
export const OTHER_VOLUME = { Small: 5, Medium: 20, Large: 50 } as const;
export function measure(items: Record<string, number>, other: OtherItem[] = []) {
  let count = 0, volume = 0;
  for (const i of ITEMS) { const q = Number(items[i.id]) || 0; count += q; volume += q * i.volume; }
  for (const o of Array.isArray(other) ? other : []) { const q = Number(o.qty) || 0; count += q; volume += q * (OTHER_VOLUME[o.size] ?? 20); }
  return { count, volume, pct: Math.round(volume / 8), hours: Math.max(2, Math.round((2 + volume / 204) * 2) / 2) };
}
export const money = (n: number) => '$' + Math.round(n).toLocaleString('en-US');
// What this mover costs for this load. null means we cannot say until they quote.
export function estimate(m: Mover, items: Record<string, number>, other?: OtherItem[]) {
  const L = measure(items, other), hours = Math.max(2, L.hours + (m.hourAdjust ?? 0));
  // Card labels: $100/hr, From $100, Free quote, Custom quote. An hourly estimate for the
  // customer's own items goes in `line` and `total`.
  if (m.pricing === 'hourly' && m.rate) return L.count === 0
    ? { hours, total: null, label: `${money(m.rate)}/hr`, line: 'Add your items for an estimate' }
    : { hours, total: m.rate * hours, label: `${money(m.rate)}/hr`, line: `About ${money(m.rate * hours)} for about ${hours} hours` };
  if (m.pricing === 'start' && m.from) return { hours, total: null, label: 'From ' + money(m.from), line: 'Final price confirmed before you hire' };
  if (m.pricing === 'custom') return { hours, total: null, label: 'Custom quote', line: 'Priced for your move, often after a quick look' };
  return { hours, total: null, label: 'Free quote', line: 'Priced from your item list' };
}
const D = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const shortDate = (s: string) => !s ? 'Date not set' : D(s).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
export const longDate = (s: string) => !s ? 'Date not set' : D(s).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
export const daysUntil = (s: string) => { if (!s) return NaN; const n = new Date(); return Math.round((D(s).getTime() - new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime()) / 864e5); };
export const upcomingDays = (n = 28) => Array.from({ length: n }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i + 2); return iso(d); });
