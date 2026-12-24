import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useAuth } from './auth';
import { estimate, upcomingDays } from './load';
import { searchMovers } from './movers';
import { SAMPLE } from './sample';
import type { Mover, Move } from './types';

// Everything a guest plans stays on the phone, so closing the app loses nothing.
const KEY = 'packrocket.v2';
const fresh = (): Move => ({ name: '', phone: '', from: '', fromNote: '', to: '', toNote: '', fromCity: '', fromState: '', fromZip: '', toCity: '', toState: '', toZip: '', date: '', window: '8 to 10 AM', note: '', items: {}, status: 'plan', moverId: null, offer: null, messages: [], done: [] });
const demoMove = (): Move => ({ ...fresh(), date: upcomingDays()[18], from: '1422 E Susquehanna Ave', fromNote: 'Fishtown, third floor', fromCity: 'Philadelphia', fromState: 'PA', fromZip: '19125', to: '1910 S Chadwick St', toNote: 'Point Breeze, ground floor', toCity: 'Philadelphia', toState: 'PA', toZip: '19145', items: { bed: 1, dresser: 1, desk: 1, bike: 1, box: 21 } });

type Saved = { demo: boolean; place: string; move: Move; kept: string[]; blocked: string[] };
type Store = Saved & {
  ready: boolean; movers: Mover[]; loading: boolean; failed: boolean; waking: boolean; within: number; setWithin: (miles: number) => void; refreshIfStale: () => void;
  setDemo: (d: boolean) => void; search: (p: string) => void; retry: () => void; block: (id: string) => void; unblockAll: () => void;
  edit: (m: Partial<Move>) => void; clearMove: () => void; setItem: (id: string, q: number) => void; keep: (id: string) => boolean;
  send: (moverId: string) => void; decline: () => void; book: () => void; cancel: () => void; say: (t: string) => void;
  mover: (id?: string | null) => Mover | undefined;
};
const Ctx = createContext<Store | null>(null);
export const useStore = () => { const s = useContext(Ctx); if (!s) throw new Error('StoreProvider is missing'); return s; };

export function StoreProvider({ children }: { children: ReactNode }) {
  const [s, set] = useState<Saved>({ demo: false, place: '', move: fresh(), kept: [], blocked: [] });
  const [ready, setReady] = useState(false), [live, setLive] = useState<Mover[]>([]), [loading, setLoading] = useState(false), [failed, setFailed] = useState(false), [waking, setWaking] = useState(false), [within, setWithin] = useState(0);
  const run = useRef(0), timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (f: () => void, ms: number) => { timers.current.push(setTimeout(f, ms)); };

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => { if (v) { const p = JSON.parse(v) as Saved; if (p.move.status === 'sent' && p.demo) p.move = { ...p.move, status: 'plan', moverId: null }; set(p.demo ? { ...p, demo: false, kept: [], move: fresh(), blocked: p.blocked ?? [] } : { ...p, blocked: p.blocked ?? [] }); } }).catch(() => {}).finally(() => setReady(true));
    const t = timers.current; return () => t.forEach(clearTimeout);
  }, []);
  useEffect(() => { if (ready) AsyncStorage.setItem(KEY, JSON.stringify(s)).catch(() => {}); }, [s, ready]);

  // Browsing movers never needs a sign-in. The free server can take up to a minute to wake after
  // a quiet spell, so a first try that runs out of time is tried once more before showing an error.
  const load = useCallback(async (place: string, wide: number) => {
    const id = ++run.current; setLoading(true); setFailed(false); setWaking(false);
    for (let attempt = 0; attempt < 2; attempt++) {
      try { const m = await searchMovers(place, wide); if (id === run.current) { setLive(m); setLoading(false); } return; }
      catch { if (id !== run.current) return; if (attempt === 0) setWaking(true); }
    }
    if (id === run.current) { setLive([]); setFailed(true); setLoading(false); setWaking(false); }
  }, []);
  useEffect(() => { if (ready && !s.demo) load(s.place, within); }, [ready, s.demo, s.place, within, load]);
  // Movers change their cards and prices. Coming back to the app after a minute or more fetches
  // them again, so customers see what movers last saved.
  const loadedAt = useRef(0), latest = useRef({ place: s.place, within, demo: s.demo });
  latest.current = { place: s.place, within, demo: s.demo };
  useEffect(() => { if (!loading && !failed) loadedAt.current = Date.now(); }, [loading, failed]);
  const refreshIfStale = useCallback(() => { const l = latest.current; if (!l.demo && Date.now() - loadedAt.current > 60_000) load(l.place, l.within); }, [load]);
  useEffect(() => { const sub = AppState.addEventListener('change', (st) => { if (st === 'active') refreshIfStale(); }); return () => sub.remove(); }, [refreshIfStale]);
  useEffect(() => setWithin(0), [s.place]);

  // Signing out clears this phone's move, shortlist and search, so the next person starts fresh.
  // A guest who signs in keeps what they planned (nothing is cleared on sign-in).
  const { ready: authReady, session } = useAuth(), was = useRef<string | null | undefined>(undefined), signedIn = session?.email ?? null;
  useEffect(() => {
    if (!authReady || !ready) return;
    if (was.current && !signedIn) set((p) => ({ ...p, move: fresh(), place: '', kept: [], blocked: [] }));
    was.current = signedIn;
  }, [authReady, ready, signedIn]);
  const movers = (s.demo ? SAMPLE : live).filter((m) => !s.blocked.includes(m.id));
  const value = useMemo<Store>(() => {
    const move = (f: (m: Move) => Partial<Move>) => set((p) => ({ ...p, move: { ...p.move, ...f(p.move) } }));
    const msg = (text: string, mine = false) => ({ id: `${Date.now()}-${Math.random()}`, mine, text });
    return {
      ...s, ready, movers, loading, failed, waking, within, setWithin, refreshIfStale,
      setDemo: (demo) => set((p) => p.demo === demo ? p : ({ ...p, demo, kept: [], move: demo ? demoMove() : { ...fresh(), items: p.move.status === 'plan' ? p.move.items : {} } })),
      search: (place) => set((p) => ({ ...p, place })), retry: () => load(s.place, within),
      block: (id) => set((p) => ({ ...p, blocked: [...new Set([...p.blocked, id])], kept: p.kept.filter((x) => x !== id) })),
      unblockAll: () => set((p) => ({ ...p, blocked: [] })),
      edit: (m) => move(() => m),
      clearMove: () => set((p) => ({ ...p, move: p.demo ? demoMove() : fresh(), place: '' })),
      setItem: (id, q) => move((m) => ({ items: { ...m.items, [id]: Math.max(0, q) } })),
      keep: (id) => { if (s.kept.includes(id)) { set((p) => ({ ...p, kept: p.kept.filter((x) => x !== id) })); return true; } if (s.kept.length > 2) return false; set((p) => ({ ...p, kept: [...p.kept, id] })); return true; },
      // Sending, booking and chat run on the phone in demo mode. They stay off for real movers until the secure backend is in place.
      send: (moverId) => {
        if (!s.demo) return;
        move(() => ({ status: 'sent', moverId }));
        later(() => move((m) => {
          if (m.status !== 'sent') return {};
          const v = SAMPLE.find((x) => x.id === moverId)!, e = estimate(v, m.items), total = e.total ?? (v.from ? v.from + 75 : 620);
          return { status: 'offer', offer: { moverId, pricing: v.pricing, rate: v.rate, hours: v.pricing === 'hourly' ? e.hours : undefined, total, crew: v.crew, fees: 'None for stairs or fuel', message: v.pricing === 'hourly' ? `That day works. Your list looks like a ${e.hours}-hour job for us, stairs included.` : 'That day works. I went through your list and this price covers everything on it.' } };
        }), 3500);
      },
      decline: () => move(() => ({ status: 'plan', moverId: null, offer: null })),
      book: () => move((m) => ({ status: 'booked', done: ['book'], messages: [msg('Hi, you are on our calendar.'), msg('How wide is the stairwell at the turn? Want to be sure the big pieces go down in one go.')], offer: m.offer })),
      cancel: () => move(() => ({ status: 'plan', moverId: null, offer: null, messages: [], done: [] })),
      say: (t) => { move((m) => ({ messages: [...m.messages, msg(t, true)] })); if (s.demo) later(() => move((m) => m.status === 'booked' ? { messages: [...m.messages, msg('Got it, adding that to the job sheet.')] } : {}), 1800); },
      mover: (id) => movers.find((m) => m.id === id),
    };
  }, [s, ready, movers, loading, failed, waking, within, load, refreshIfStale]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
