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
export const lum = (hex: string) => { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
const tintOf = (hex: string) => { const n = parseInt(hex.slice(1), 16), mix = (c: number) => Math.round(c + (255 - c) * 0.82); return `rgb(${mix(n >> 16)},${mix((n >> 8) & 255)},${mix(n & 255)})`; };
export const TRUCK_COLORS = ['#F2B632', '#2C5BE0', '#CF4427', '#B59CF0', '#F58AB0', '#1F7F8C', '#E2823F', '#10261A'];

// Lettering styles a mover can pick for their truck. `wide` is how wide one letter runs, for fitting the side panel.
export type LetterKey = 'bold' | 'slab' | 'script' | 'tall' | 'retro';
export const LETTERING: { key: LetterKey; label: string; font: string; wide: number; max: number; caps?: boolean }[] = [
  { key: 'slab', label: 'Slab', font: F.slab, wide: 0.72, max: 33 },
  { key: 'bold', label: 'Clean', font: F.h8, wide: 0.56, max: 33 },
  { key: 'script', label: 'Script', font: F.script, wide: 0.54, max: 40 },
  { key: 'tall', label: 'Tall', font: F.tall, wide: 0.42, max: 31, caps: true },
  { key: 'retro', label: 'Retro', font: F.retro, wide: 0.62, max: 32 },
];
export type Lettering = { font?: string; line1?: string; line2?: string; logo?: string };

export function paint(id: string, name: string, own?: string, letters: Lettering = {}) {
  const h = hash(id), mine = own && /^#[0-9a-fA-F]{6}$/.test(own);
  const [color, onColor, tint] = mine ? [own!, lum(own!) > 0.6 ? '#10261A' : '#FFFFFF', tintOf(own!)] : PAINT[h % PAINT.length];
  const style = LETTERING.find((x) => x.key === letters.font) ?? LETTERING[[1, 0, 2][(h >>> 4) % 3]] ?? LETTERING[0];
  const s = letters.line1?.trim() ? { line1: letters.line1.trim(), line2: letters.line2?.trim() ?? '' } : signage(name);
  const up = (t: string) => (style.caps ? t.toUpperCase() : t), line1 = up(s.line1), line2 = up(s.line2), longest = Math.max(line1.length, line2.length, 1);
  return { line1, line2, color, onColor, tint, font: style.font, letterKey: style.key, logo: letters.font === 'logo' && letters.logo ? letters.logo : undefined, fontSize: Math.min(style.max, Math.floor(182 / (longest * style.wide))) };
}

type Rec = { id: string; fields: Record<string, any> };
const list = (v: any): string[] => Array.isArray(v) ? v : String(v ?? '').split(',').map((x) => x.trim()).filter(Boolean);

export function fromApi(r: Rec): Mover {
  const f = r.fields, name = f.Name || 'Mover', price = Number(f['Starting price']) || 0, rate = Number(f['Hourly Rate']) || 0;
  const type: Mover['pricing'] = f['Pricing Type'] === 'hourly' && rate ? 'hourly' : f['Pricing Type'] === 'start' && price ? 'start' : f['Pricing Type'] === 'custom' ? 'custom' : price && f['Pricing Type'] !== 'quote' ? 'start' : 'quote';
  // The card's look is saved apart from the lettering style. Older saves kept the look in Truck Font.
  const look: Mover['look'] = f['Truck Look'] === 'logo' || f['Truck Look'] === 'crew' || f['Truck Look'] === 'letters' ? f['Truck Look'] : f['Truck Font'] === 'logo' || f['Truck Font'] === 'crew' ? f['Truck Font'] : 'letters';
  const logoUrl = f.Logo?.[0]?.url, coverUrl = f['Hero Photo']?.[0]?.url, shown = look === 'logo' && !logoUrl ? 'letters' : look === 'crew' && !coverUrl ? 'letters' : look;
  return {
    id: String(r.id), name, ...paint(String(r.id), name, f['Truck Color'], { font: shown === 'logo' ? 'logo' : f['Truck Font'], line1: f['Truck Line 1'], line2: f['Truck Line 2'], logo: logoUrl }), badge: logoUrl || undefined, look: shown, verified: f['PackRocket Verified'] === true,
    pricing: type, from: price || undefined, rate: rate || undefined, insurance: f.Insurance || '',
    rating: f.Rating ? Number(f.Rating) : null, reviews: null, miles: f._distanceMiles ?? null,
    city: [f.City, f.State].filter(Boolean).join(', '), lat: Number(f.Lat) || null, lng: Number(f.Lng) || null,
    area: list(f['Service Areas']).join(', '), tagline: list(f.Services).slice(0, 3).join(', ') || 'Local movers',
    about: f.Description || '', services: list(f.Services), serviceIds: Array.isArray(f['Service IDs']) ? f['Service IDs'] : null, coverage: f.Coverage || '', distance: typeof f['Distance Miles'] === 'number' ? f['Distance Miles'] : null, photos: [...(shown === 'crew' ? [] : f['Hero Photo'] ?? []), ...(f.Photo ?? [])].map((p: any) => p.url).filter(Boolean),
    cover: shown === 'crew' ? coverUrl : undefined,
    crew: f['Crew Size'] ? `${f['Crew Size']} movers${f['Crew Type'] === 'labor_only' ? ', you supply the truck' : ' and a truck'}` : f['Crew Label'] || '', replies: f['Response Time'] || '',
  };
}

export async function searchMovers(place: string, within = 0): Promise<Mover[]> {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 45000); // the server can take a while to wake up
  try {
    const res = await fetch(`${API}/api/movers?listed=1&${place.trim() ? 'query=' + encodeURIComponent(place.trim()) + (within ? '&within=' + within : '') : 'all=1'}`, { signal: ctl.signal });
    if (!res.ok) throw new Error('search failed');
    return ((await res.json()).records ?? []).map(fromApi);
  } finally { clearTimeout(t); }
}
