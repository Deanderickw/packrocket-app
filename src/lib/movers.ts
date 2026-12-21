import type { Mover } from './types';
import { F } from '../ui/theme';

const API = process.env.EXPO_PUBLIC_API_URL ?? 'https://packrocket-api.onrender.com';

// Until movers can paint their own truck, each one gets a steady color from its id.
const PAINT = [
  ['#F2B632', '#10261A', '#FCF0D2'], ['#2C5BE0', '#FFFFFF', '#DCE6FD'], ['#CF4427', '#FFFFFF', '#FBE1D9'],
  ['#B59CF0', '#10261A', '#EEE8FC'], ['#F58AB0', '#10261A', '#FDE5EE'], ['#1F7F8C', '#FFFFFF', '#D8EEF0'],
];
const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

export function signage(name: string) {
  const w = name.replace(/\b(llc|inc|co)\b\.?/gi, '').replace(/[,\s]+$/, '').trim().split(/\s+/);
  let best = [name, ''], gap = 1e9;
  for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '), g = Math.max(a.length, b.length); if (g < gap) { gap = g; best = [a, b]; } }
  if (w.length === 1) best = [w[0], ''];
  return { line1: best[0], line2: best[1], longest: Math.max(best[0].length, best[1].length) };
}

// Light text on dark paint, dark text on light paint.
const lum = (hex: string) => { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
const tintOf = (hex: string) => { const n = parseInt(hex.slice(1), 16), mix = (c: number) => Math.round(c + (255 - c) * 0.82); return `rgb(${mix(n >> 16)},${mix((n >> 8) & 255)},${mix(n & 255)})`; };
export const TRUCK_COLORS = ['#F2B632', '#2C5BE0', '#CF4427', '#B59CF0', '#F58AB0', '#1F7F8C', '#E2823F', '#10261A'];

export function paint(id: string, name: string, own?: string) {
  const h = hash(id), s = signage(name), mine = own && /^#[0-9a-fA-F]{6}$/.test(own);
  const [color, onColor, tint] = mine ? [own!, lum(own!) > 0.6 ? '#10261A' : '#FFFFFF', tintOf(own!)] : PAINT[h % PAINT.length];
  const font = [F.h8, F.slab, F.script][(h >> 4) % 3], wide = font === F.slab ? 0.72 : font === F.script ? 0.46 : 0.56;
  return { line1: s.line1, line2: s.line2, color, onColor, tint, font, fontSize: Math.min(font === F.script ? 42 : 33, Math.floor(182 / (s.longest * wide))) };
}

type Rec = { id: string; fields: Record<string, any> };
const list = (v: any): string[] => Array.isArray(v) ? v : String(v ?? '').split(',').map((x) => x.trim()).filter(Boolean);

export function fromApi(r: Rec): Mover {
  const f = r.fields, name = f.Name || 'Mover', price = Number(f['Starting price']) || 0, rate = Number(f['Hourly Rate']) || 0;
  const type = f['Pricing Type'] === 'hourly' && rate ? 'hourly' : f['Pricing Type'] === 'start' && price ? 'start' : price && f['Pricing Type'] !== 'quote' ? 'start' : 'quote';
  return {
    id: String(r.id), name, ...paint(String(r.id), name, f['Truck Color']),
    pricing: type, from: price || undefined, rate: rate || undefined, insurance: f.Insurance || '',
    rating: f.Rating ? Number(f.Rating) : null, reviews: null, miles: f._distanceMiles ?? null,
    city: [f.City, f.State].filter(Boolean).join(', '), lat: Number(f.Lat) || null, lng: Number(f.Lng) || null,
    area: list(f['Service Areas']).join(', '), tagline: list(f.Services).slice(0, 3).join(', ') || 'Local movers',
    about: f.Description || '', services: list(f.Services), photos: [...(f['Hero Photo'] ?? []), ...(f.Photo ?? [])].map((p: any) => p.url).filter(Boolean),
    crew: f['Crew Size'] ? `${f['Crew Size']} movers${f['Crew Type'] === 'labor_only' ? ', you supply the truck' : ' and a truck'}` : f['Crew Label'] || '', replies: f['Response Time'] || '',
  };
}

export async function searchMovers(place: string): Promise<Mover[]> {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 45000); // the server can take a while to wake up
  try {
    const res = await fetch(`${API}/api/movers?query=${encodeURIComponent(place)}`, { signal: ctl.signal });
    if (!res.ok) throw new Error('search failed');
    return ((await res.json()).records ?? []).map(fromApi);
  } finally { clearTimeout(t); }
}
