import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { call, getSession } from './api';
import { paint } from './movers';
import type { Pricing } from './types';
import type { Review } from '../ui/form';

export type Status = 'sent' | 'offered' | 'declined' | 'booked' | 'cancelled' | 'completed';
export type Offer = { pricing: 'hourly' | 'fixed'; total: number; rate: number | null; hours: number | null; window: string; message: string };
// One request as the customer sees it.
export type Request = {
  id: string; status: Status; moverName: string; listingId: string | null; truckColor: string; truckFont?: string; truckLine1?: string; truckLine2?: string; moverLogo?: string; moverPhone: string; connected?: boolean;
  moveDate: string; preferredTime: string; pickupAddress: string; dropoffAddress: string; notes: string;
  items: Record<string, number> | null; offer: Offer | null;
  lastMessage: { body: string; senderType: string } | null; unreadCount: number;
  review?: Review | null; canReview?: boolean;
};
// One request as the mover sees it.
export type Job = {
  mover_seen_at?: string | null;
  id: string; status: Status; customer_name: string; customer_phone: string; move_date: string; preferred_time: string | null;
  pickup_address: string | null; dropoff_address: string | null; home_size: string | null; notes: string | null; items: Record<string, number> | null;
  offer_pricing: 'hourly' | 'fixed' | null; offer_total: number | null; offer_rate: number | null; offer_hours: number | null; offer_window: string | null; offer_message: string | null;
  created_at: string; lastMessage: { body: string; senderType: string } | null; unreadCount: number; review?: Review | null; connected?: boolean;
};
export type MsgStatus = 'sent' | 'delivered' | 'read';
export type Thread = { closed?: boolean; locked?: boolean; messages: { id: string; sender_type: 'customer' | 'mover'; body: string; created_at: string; status?: MsgStatus }[]; lead: { id: string; moverName: string; customerName: string; customerPhone: string; moveDate: string; status?: Status; locked?: boolean; listingId?: string | null; truckColor?: string; truckFont?: string; truckLine1?: string; truckLine2?: string; moverLogo?: string } };

// Loads while the screen is on screen, and again every `every` ms. With `keep`, the last result is
// kept per signed-in account (in memory and on the phone), so the screen opens showing what it had
// and refreshes quietly instead of going blank. Another account never sees it: the key has the email.
const kept = new Map<string, unknown>();
// On sign-out: forget everything kept for that account (messages, requests, stats), on the phone too.
export async function forgetAccount(email: string) {
  for (const k of [...kept.keys()]) if (k.includes(`.${email}.`)) kept.delete(k);
  try { const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith('packrocket.cache.') && k.includes(`.${email}.`)); if (keys.length) await AsyncStorage.multiRemove(keys); } catch {}
}
export const keptKey = (name: string) => { const s = getSession(); return s ? `packrocket.cache.${s.role}.${s.email}.${name}` : ''; };
export function useLive<T>(load: () => Promise<T>, every = 15000, on = true, keep?: string) {
  const key = keep ? keptKey(keep) : '';
  const [data, setData] = useState<T | null>(() => (key ? (kept.get(key) as T) ?? null : null)), [error, setError] = useState(''), [loading, setLoading] = useState(true);
  const fn = useRef(load); fn.current = load;
  const keyRef = useRef(key); keyRef.current = key;
  useEffect(() => {
    if (!key || kept.has(key)) { setData(key ? (kept.get(key) as T) : null); return; }
    setData(null);
    AsyncStorage.getItem(key).then((v) => { if (v && keyRef.current === key && !kept.has(key)) { const d = JSON.parse(v); kept.set(key, d); setData(d); } }).catch(() => {});
  }, [key]);
  const run = useCallback(async () => {
    const k = keyRef.current;
    try {
      const d = await fn.current();
      if (k !== keyRef.current) return; // signed into another account meanwhile
      setData(d); setError('');
      if (k) { kept.set(k, d); AsyncStorage.setItem(k, JSON.stringify(d)).catch(() => {}); }
    } catch (e: any) { setError(e?.message ?? 'Something went wrong'); }
    setLoading(false);
  }, []);
  // Refreshes while the screen is open, and again the moment the app comes back to the front.
  useFocusEffect(useCallback(() => {
    if (!on) return; run(); const t = setInterval(run, every);
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') run(); });
    return () => { clearInterval(t); sub.remove(); };
  }, [run, every, on]));
  return { data, error, loading, reload: run };
}

const me = () => getSession()?.email ?? '';
export const api = {
  requests: async (): Promise<Request[]> => { const j = await call('/api/customer/moves', { query: { email: me() } }); return [...j.upcoming, ...j.past]; },
  jobs: async (): Promise<Job[]> => (await call('/api/messages', { query: { email: me() } })).messages,
  thread: (id: string): Promise<Thread> => call(`/api/leads/${id}/messages`, { query: { email: me() } }),
  say: (id: string, body: string) => call(`/api/leads/${id}/messages`, { body: { email: me(), body } }),
  offer: (id: string, o: { pricing: 'hourly' | 'fixed'; total?: number; rate?: number; hours?: number; window: string; message: string }) => call(`/api/leads/${id}/offer`, { body: { email: me(), ...o } }),
  decline: (id: string) => call(`/api/leads/${id}/decline`, { body: { email: me() } }),
  book: (id: string) => call(`/api/leads/${id}/book`, { body: { email: me() } }),
  // Hire the mover: accept their offer. Free, after connecting.
  hire: (id: string) => call<{ ok: boolean; status: Status }>(`/api/leads/${id}/hire`, { body: {} }),
  // The $1.49 fee: it connects you with the mover (chat and calling). It doesn't book the move.
  checkout: (id: string) => call<{ ok: boolean; url?: string; connected?: boolean }>(`/api/leads/${id}/checkout`, { body: {} }),
  confirmPayment: (id: string) => call<{ ok: boolean; connected: boolean; paid?: boolean }>(`/api/leads/${id}/confirm-payment`, { body: {} }),
  cancel: (id: string) => call(`/api/leads/${id}/cancel`, { body: { email: me() } }),
  review: (id: string, rating: number, comment: string): Promise<{ review: Review }> => call(`/api/leads/${id}/review`, { body: { email: me(), rating, comment } }),
  reply: (reviewId: string, reply: string): Promise<{ review: Review }> => call(`/api/reviews/${reviewId}/reply`, { body: { email: me(), reply } }),
  moverReviews: (listingId: string): Promise<{ reviews: any[]; averageRating: number; totalReviews: number }> => call(`/api/reviews/${encodeURIComponent(listingId)}`),
};

// One conversation in the Messages list.
export type Convo = {
  id: string; status: Status; moveDate: string; closed: boolean; name: string; listingId: string | null;
  truckColor: string; truckFont: string; truckLine1: string; truckLine2: string; moverLogo: string;
  lastMessage: { body: string; senderType: string; createdAt: string } | null; unreadCount: number; archived: boolean;
};
export type Prefs = { push: Record<PrefKind, boolean>; email: Record<PrefKind, boolean>; previews: boolean; readReceipts: boolean };
export type PrefKind = 'messages' | 'requests' | 'offers' | 'bookings' | 'cancellations' | 'reminders' | 'approval' | 'promos';
export type Stats = {
  requests: number; booked: number; upcoming: number; completed: number; cancelled: number; declined: number; open: number;
  conversion: number | null; responseMinutes: number | null; rating: number | null; reviews: number; agreedValue: number;
  monthly: { month: string; completed: number; requests?: number; booked?: number }[];
};
const role = () => getSession()?.role ?? 'customer';
export const more = {
  threads: async (): Promise<Convo[]> => (await call<{ threads: Convo[] }>('/api/threads', { query: { role: role() } })).threads,
  threadState: (id: string, action: 'archive' | 'unarchive' | 'remove' | 'remove_history') => call(`/api/threads/${id}/state`, { body: { action } }),
  prefs: async (): Promise<{ prefs: Prefs; required: { email: PrefKind[] } }> => call('/api/prefs', { query: { role: role() } }),
  savePrefs: async (prefs: Prefs): Promise<Prefs> => (await call<{ prefs: Prefs }>('/api/prefs', { method: 'PUT', body: { role: role(), prefs } })).prefs,
  addresses: async (): Promise<{ id: string; label: string; address: string }[]> => (await call<{ addresses: any[] }>('/api/addresses')).addresses,
  addAddress: (label: string, address: string) => call('/api/addresses', { body: { label, address } }),
  removeAddress: (id: string) => call(`/api/addresses/${id}`, { method: 'DELETE' }),
  availability: (): Promise<{ capacity: number; unavailable: string[]; full: string[] }> => call('/api/mover/availability'),
  setDayOff: (day: string, off: boolean) => call('/api/mover/availability', { body: { day, off } }),
  setCapacity: (capacity: number) => call('/api/mover/capacity', { method: 'PUT', body: { capacity } }),
  stats: (range: string): Promise<Stats> => call('/api/mover/stats', { query: { range } }),
};

export const ACTIVE: Status[] = ['booked', 'offered', 'sent'];
export const truckFor = (r: Pick<Request, 'listingId' | 'moverName' | 'truckColor' | 'truckFont' | 'truckLine1' | 'truckLine2' | 'moverLogo' | 'id'>) => paint(r.listingId ?? r.id, r.moverName, r.truckColor, { font: r.truckFont, line1: r.truckLine1, line2: r.truckLine2, logo: r.moverLogo });
export const offerLine = (o: Offer) => o.pricing === 'hourly' && o.rate && o.hours ? `$${Math.round(o.rate)} an hour, about ${o.hours} hours` : 'Fixed price';
export type { Pricing };
