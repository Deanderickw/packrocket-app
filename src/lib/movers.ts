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

export function paint(id: string, name: string) {
  const h = hash(id), [color, onColor, tint] = PAINT[h % PAINT.length], s = signage(name);
  const font = [F.h8, F.slab, F.script][(h >> 4) % 3], wide = font === F.slab ? 0.72 : font === F.script ? 0.46 : 0.56;
  return { line1: s.line1, line2: s.line2, color, onColor, tint, font, fontSize: Math.min(font === F.script ? 42 : 33, Math.floor(182 / (s.longest * wide))) };
}

type Rec = { id: string; fields: Record<string, any> };
const list = (v: any): string[] => Array.isArray(v) ? v : String(v ?? '').split(',').map((x) => x.trim()).filter(Boolean);

export function fromApi(r: Rec): Mover {
  const f = r.fields, name = f.Name || 'Mover', price = Number(f['Starting price']) || 0;
  return {
    id: String(r.id), name, ...paint(String(r.id), name),
    pricing: price ? 'start' : 'quote', from: price || undefined,
    rating: f.Rating ? Number(f.Rating) : null, reviews: null, miles: f._distanceMiles ?? null,
    city: [f.City, f.State].filter(Boolean).join(', '), lat: Number(f.Lat) || null, lng: Number(f.Lng) || null,
    area: list(f['Service Areas']).join(', '), tagline: list(f.Services).slice(0, 3).join(', ') || 'Local movers',
    about: f.Description || '', services: list(f.Services), photos: [...(f['Hero Photo'] ?? []), ...(f.Photo ?? [])].map((p: any) => p.url).filter(Boolean),
    crew: f['Crew Label'] || '', replies: f['Response Time'] || '',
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
