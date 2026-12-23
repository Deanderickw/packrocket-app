import { call } from './api';
import type { Mover } from './types';

// Where a mover works, from their own listed towns (see /api/movers/:id/service-area on the server).
export type Town = { name: string; lat: number | null; lng: number | null; state: string };
export type ServiceArea = {
  base: { lat: number; lng: number; city: string; state: string } | null;
  radiusMiles: number | null; towns: Town[]; states: string[];
  longDistance: boolean; longDistanceNotes: string[];
};
const cache = new Map<string, Promise<ServiceArea>>();
export function loadServiceArea(id: string) {
  if (!cache.has(id)) cache.set(id, call<ServiceArea & { ok: boolean }>(`/api/movers/${encodeURIComponent(id)}/service-area`).catch((e) => { cache.delete(id); throw e; }));
  return cache.get(id)!;
}
// Sample movers have no server record: use what the sample says, and nothing more.
export const sampleArea = (m: Mover): ServiceArea => ({ base: m.lat != null && m.lng != null ? { lat: m.lat, lng: m.lng, city: m.city, state: '' } : null, radiusMiles: null, towns: [], states: [], longDistance: false, longDistanceNotes: [] });

const list = (xs: string[]) => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;
export const placed = (a: ServiceArea) => a.towns.filter((t) => t.lat != null && t.lng != null);
// One line a customer can read at a glance.
export function summary(a: ServiceArea, m?: Mover) {
  const n = a.towns.length, where = a.states.length ? (a.states.length === 1 ? ` in ${a.states[0]}` : ` across ${list(a.states)}`) : '';
  if (n) return `Serves ${n} ${n === 1 ? 'city' : 'cities'}${where}`;
  if (a.base && a.radiusMiles) return `Works within ${a.radiusMiles} miles of ${[a.base.city, a.base.state].filter(Boolean).join(', ') || 'their base'}`;
  if (m?.area) return `Serves ${m.area}`;
  return 'Ask this mover where they work';
}
