import polygonClipping, { type MultiPolygon, type Ring } from 'polygon-clipping';
import type { ServiceArea, Town } from './serviceArea';

// Map math for the service area: the green coverage shapes, the zoom that fits them,
// grouping nearby towns into one bubble, and which town names have room to show.
export type LatLng = { latitude: number; longitude: number };
export type Shape = { outer: LatLng[]; holes: LatLng[][] };
export type Region = LatLng & { latitudeDelta: number; longitudeDelta: number };
export type Placed = Town & { lat: number; lng: number };

// Each listed town is shown as the town plus a few miles around it. Overlapping towns merge into one
// shape, so nothing between far-apart towns (or a whole state) is ever painted as covered.
export const TOWN_MILES = 6;

function ring(lat: number, lng: number, miles: number, steps = 48): Ring {
  const dLat = miles / 69, dLng = miles / (69 * Math.cos((lat * Math.PI) / 180));
  const pts: Ring = [];
  for (let i = 0; i <= steps; i++) { const a = (i / steps) * Math.PI * 2; pts.push([lng + dLng * Math.cos(a), lat + dLat * Math.sin(a)]); }
  return pts;
}
const toLL = (r: Ring): LatLng[] => r.map(([lng, lat]) => ({ latitude: lat, longitude: lng }));

export function coverage(area: ServiceArea, pts: Placed[]): Shape[] {
  // A mover who gave only a radius (no towns) gets that radius around their base, as they stated it.
  const discs: MultiPolygon = pts.length ? pts.map((p) => [ring(p.lat, p.lng, TOWN_MILES)])
    : area.base && area.radiusMiles ? [[ring(area.base.lat, area.base.lng, area.radiusMiles, 72)]] : [];
  if (!discs.length) return [];
  let merged: MultiPolygon;
  try { merged = discs.length === 1 ? discs : polygonClipping.union(discs[0], ...discs.slice(1)); } catch { merged = discs; }
  return merged.map(([outer, ...holes]) => ({ outer: toLL(outer), holes: holes.map(toLL) }));
}

// The smallest view that shows every shape, with some room around it.
export function fit(shapes: Shape[], fallback?: LatLng | null): Region | undefined {
  const all = shapes.flatMap((s) => s.outer);
  if (!all.length) return fallback ? { ...fallback, latitudeDelta: 0.35, longitudeDelta: 0.35 } : undefined;
  const la = Math.min(...all.map((p) => p.latitude)), lb = Math.max(...all.map((p) => p.latitude));
  const oa = Math.min(...all.map((p) => p.longitude)), ob = Math.max(...all.map((p) => p.longitude));
  return { latitude: (la + lb) / 2, longitude: (oa + ob) / 2, latitudeDelta: Math.max(0.08, (lb - la) * 1.25), longitudeDelta: Math.max(0.08, (ob - oa) * 1.25) };
}
export const edges = (shapes: Shape[]) => shapes.flatMap((s) => s.outer);

// Where a point lands on screen for the current view (good enough at city scale).
function px(p: { lat: number; lng: number }, r: Region, w: number, h: number) {
  return { x: ((p.lng - (r.longitude - r.longitudeDelta / 2)) / r.longitudeDelta) * w, y: (((r.latitude + r.latitudeDelta / 2) - p.lat) / r.latitudeDelta) * h };
}

export type Group = { key: string; towns: Placed[]; lat: number; lng: number };
// Towns closer than `gap` points on screen become one bubble with a count. Zooming in splits them.
export function group(pts: Placed[], r: Region, w: number, h: number, gap = 44): Group[] {
  const out: (Group & { x: number; y: number })[] = [];
  for (const p of [...pts].sort((a, b) => a.name.localeCompare(b.name))) {
    const s = px(p, r, w, h), near = out.find((g) => Math.hypot(g.x - s.x, g.y - s.y) < gap);
    if (near) {
      near.towns.push(p); const n = near.towns.length;
      near.lat += (p.lat - near.lat) / n; near.lng += (p.lng - near.lng) / n;
      const c = px(near, r, w, h); near.x = c.x; near.y = c.y;
    } else out.push({ key: p.name + p.lat, towns: [p], lat: p.lat, lng: p.lng, ...s });
  }
  return out.map(({ x, y, ...g }) => ({ ...g, key: g.towns.map((t) => t.name).join('|') }));
}

// Town names show only where they fit without touching another name or a dot.
// `keep` (the tapped town) always gets its name.
export function roomFor(groups: Group[], r: Region, w: number, h: number, keep?: string): Set<string> {
  const singles = groups.filter((g) => g.towns.length === 1), taken: { x0: number; y0: number; x1: number; y1: number }[] = [], shown = new Set<string>();
  for (const g of groups) { const s = px(g, r, w, h); taken.push({ x0: s.x - 12, y0: s.y - 12, x1: s.x + 12, y1: s.y + 12 }); }
  const order = [...singles].sort((a, b) => (a.towns[0].name === keep ? -1 : b.towns[0].name === keep ? 1 : 0));
  for (const g of order) {
    const s = px(g, r, w, h), wd = g.towns[0].name.length * 7.4 + 18;
    const box = { x0: s.x + 10, y0: s.y - 12, x1: s.x + 10 + wd, y1: s.y + 12 };
    const fits = box.x1 < w - 4 && box.y0 > 0 && box.y1 < h;
    const clear = !taken.some((t) => !(box.x1 < t.x0 || box.x0 > t.x1 || box.y1 < t.y0 || box.y0 > t.y1) && !(t.x0 === s.x - 12 && t.y0 === s.y - 12));
    if (g.towns[0].name === keep || (fits && clear)) { shown.add(g.towns[0].name); taken.push(box); }
  }
  return shown;
}
