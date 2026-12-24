import { API, call } from './api';
import type { Mover } from './types';

// Where a mover works, from their own listed towns (see /api/movers/:id/service-area on the server).
export type Town = { name: string; lat: number | null; lng: number | null; state: string };
export type ServiceArea = {
  base: { lat: number; lng: number; city: string; state: string } | null;
  radiusMiles: number | null; towns: Town[]; states: string[];
  longDistance: boolean; longDistanceNotes: string[];
  moveTypes?: MoveTypes;
};
export type MoveTypes = { local: boolean; longDistance: boolean; interstate: boolean };
// What a mover edits: the cities they serve and the kinds of moves they take.
export type City = { name: string; state: string; lat: number; lng: number; stateName?: string };
export type AreaEdit = { towns: City[]; moveTypes: MoveTypes };
const cache = new Map<string, Promise<ServiceArea>>();
export const forgetServiceArea = (id: string) => { cache.delete(id); };
export const myServiceAreas = () => call<AreaEdit>('/api/mover/service-areas');
export const saveServiceAreas = (a: AreaEdit) => call<{ moverId: string }>('/api/mover/service-areas', { method: 'PUT', body: a });
// City search. Public, so it works the same whoever is signed in.
export async function findCities(q: string, signal?: AbortSignal): Promise<City[]> {
  const res = await fetch(`${API}/api/places?q=${encodeURIComponent(q)}`, { signal });
  if (!res.ok) throw new Error('search failed');
  return (await res.json()).places ?? [];
}
const STATES: Record<string, string> = { AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming' };
export const stateLong = (st: string) => STATES[st] ?? st;
// The edit list drawn the same way customers see it, for the preview map.
export const editPreview = (a: AreaEdit): ServiceArea => ({ base: null, radiusMiles: null, towns: a.towns.map((t) => ({ name: t.name, lat: t.lat, lng: t.lng, state: stateLong(t.state) })), states: [...new Set(a.towns.map((t) => stateLong(t.state)))], longDistance: a.moveTypes.longDistance || a.moveTypes.interstate, longDistanceNotes: [], moveTypes: a.moveTypes });
export function loadServiceArea(id: string) {
  if (!cache.has(id)) cache.set(id, call<ServiceArea & { ok: boolean }>(`/api/movers/${encodeURIComponent(id)}/service-area`)
    .then((a) => ({ ...a, base: a.base ?? null, towns: a.towns ?? [], states: a.states ?? [], longDistanceNotes: a.longDistanceNotes ?? [], longDistance: !!a.longDistance }))
    .catch((e) => { cache.delete(id); throw e; }));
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
