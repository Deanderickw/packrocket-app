import type { ArtName } from '../ui/art';
import type { Mover } from './types';

// The one list of PackRocket services. Customers pick from it under "Just need a hand?",
// movers pick from it on their profile, and matching compares the ids. Add a service here
// and it appears in both places. Never rename an id: it is stored on movers' profiles.
export type ServiceId = 'loading' | 'furniture' | 'packing' | 'heavy' | 'piano' | 'stairs' | 'storage' | 'assembly' | 'haul';
export type Service = { id: ServiceId; label: string; short: string; art: ArtName; words: RegExp; featured?: boolean };

export const SERVICES: Service[] = [
  { id: 'packing', label: 'Packing and unpacking', short: 'Packing', art: 'it-box', words: /\b(un)?pack(ing|ed)?\b|\bcrating\b|\bboxes\b/i, featured: true },
  { id: 'piano', label: 'Piano moving', short: 'Piano', art: 'it-piano', words: /\bpianos?\b/i, featured: true },
  { id: 'stairs', label: 'Tight stairs and walk-ups', short: 'Tight stairs', art: 'it-sofa', words: /\bstairs?\b|\bwalk-?ups?\b|\browhouses?\b/i, featured: true },
  { id: 'storage', label: 'Storage runs', short: 'Storage run', art: 'it-dresser', words: /\bstorage\b/i, featured: true },
  { id: 'loading', label: 'Loading and unloading', short: 'Loading', art: 'it-box', words: /\b(un)?load(ing)?\b|\blabor( only)?\b/i },
  { id: 'furniture', label: 'Furniture moving', short: 'Furniture', art: 'it-sofa', words: /\bfurniture\b|\bcouch(es)?\b|\bsofas?\b/i },
  { id: 'heavy', label: 'Heavy items', short: 'Heavy items', art: 'it-desk', words: /\bheavy\b|\bsafes?\b|\bappliances?\b|\bhot tubs?\b|\bpool tables?\b|\bantiques?\b/i },
  { id: 'assembly', label: 'Furniture assembly', short: 'Assembly', art: 'it-bed', words: /\b(dis)?assembl(y|e|ing)\b/i },
  { id: 'haul', label: 'Junk haul-away', short: 'Haul-away', art: 'it-shelf', words: /\bjunk\b|\bhaul(ing)?[- ]?(away|off)?\b|\bremoval\b/i },
];
export const serviceById = (id?: string) => SERVICES.find((s) => s.id === id);

// Does this mover offer the service? Movers who picked from the list are matched by id only.
// Movers who haven't picked yet are matched on the services they typed on their profile.
export function offers(m: Pick<Mover, 'services' | 'serviceIds'>, id: ServiceId): boolean {
  if (m.serviceIds) return m.serviceIds.includes(id);
  const s = serviceById(id);
  return !!s && m.services.some((t) => s.words.test(t));
}
// What to show on a profile: picked services by name, or the mover's own words if they haven't picked.
export const serviceNames = (m: Pick<Mover, 'services' | 'serviceIds'>) =>
  m.serviceIds ? SERVICES.filter((s) => m.serviceIds!.includes(s.id)).map((s) => s.label) : m.services;
