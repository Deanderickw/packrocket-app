import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { call, getSession } from './api';
import { paint } from './movers';
import type { Pricing } from './types';
import type { Review } from '../ui/form';

export type Status = 'sent' | 'offered' | 'declined' | 'booked' | 'cancelled' | 'completed';
export type Offer = { pricing: 'hourly' | 'fixed'; total: number; rate: number | null; hours: number | null; window: string; message: string };
// One request as the customer sees it.
export type Request = {
  id: string; status: Status; moverName: string; listingId: string | null; truckColor: string; truckFont?: string; truckLine1?: string; truckLine2?: string; moverLogo?: string; moverPhone: string;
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
  created_at: string; lastMessage: { body: string; senderType: string } | null; unreadCount: number; review?: Review | null;
};
export type Thread = { messages: { id: string; sender_type: 'customer' | 'mover'; body: string; created_at: string }[]; lead: { id: string; moverName: string; customerName: string; customerPhone: string; moveDate: string; status?: Status; listingId?: string | null; truckColor?: string; truckFont?: string; truckLine1?: string; truckLine2?: string; moverLogo?: string } };

// Loads while the screen is on screen, and again every `every` ms.
export function useLive<T>(load: () => Promise<T>, every = 15000, on = true) {
  const [data, setData] = useState<T | null>(null), [error, setError] = useState(''), [loading, setLoading] = useState(true);
  const fn = useRef(load); fn.current = load;
  const run = useCallback(async () => {
    try { setData(await fn.current()); setError(''); } catch (e: any) { setError(e?.message ?? 'Something went wrong'); }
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
  checkout: (id: string) => call<{ ok: boolean; url?: string; booked?: boolean }>(`/api/leads/${id}/checkout`, { body: {} }),
  confirmPayment: (id: string) => call<{ ok: boolean; booked: boolean; paid?: boolean }>(`/api/leads/${id}/confirm-payment`, { body: {} }),
  cancel: (id: string) => call(`/api/leads/${id}/cancel`, { body: { email: me() } }),
  review: (id: string, rating: number, comment: string): Promise<{ review: Review }> => call(`/api/leads/${id}/review`, { body: { email: me(), rating, comment } }),
  reply: (reviewId: string, reply: string): Promise<{ review: Review }> => call(`/api/reviews/${reviewId}/reply`, { body: { email: me(), reply } }),
  moverReviews: (listingId: string): Promise<{ reviews: any[]; averageRating: number; totalReviews: number }> => call(`/api/reviews/${encodeURIComponent(listingId)}`),
};

export const ACTIVE: Status[] = ['booked', 'offered', 'sent'];
export const truckFor = (r: Pick<Request, 'listingId' | 'moverName' | 'truckColor' | 'truckFont' | 'truckLine1' | 'truckLine2' | 'moverLogo' | 'id'>) => paint(r.listingId ?? r.id, r.moverName, r.truckColor, { font: r.truckFont, line1: r.truckLine1, line2: r.truckLine2, logo: r.moverLogo });
export const offerLine = (o: Offer) => o.pricing === 'hourly' && o.rate && o.hours ? `$${Math.round(o.rate)} an hour, about ${o.hours} hours` : 'Fixed price';
export type { Pricing };
