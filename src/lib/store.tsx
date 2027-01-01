import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useAuth } from './auth';
import { estimate, upcomingDays } from './load';
import { searchMovers } from './movers';
import type { Mover, Move, OtherItem } from './types';

// Everything a guest plans stays on the phone, so closing the app loses nothing.
const KEY = 'packrocket.v2';
const fresh = (): Move => ({ name: '', phone: '', from: '', fromNote: '', to: '', toNote: '', fromCity: '', fromState: '', fromZip: '', toCity: '', toState: '', toZip: '', date: '', window: '8 to 10 AM', note: '', items: {}, other: [], status: 'plan', moverId: null, offer: null, messages: [], done: [] });

type Saved = { place: string; move: Move; kept: string[]; blocked: string[] };
type Store = Saved & {
  ready: boolean; movers: Mover[]; loading: boolean; failed: boolean; waking: boolean; within: number; setWithin: (miles: number) => void; refreshIfStale: () => void;
  search: (p: string) => void; retry: () => void; block: (id: string) => void; unblockAll: () => void;
  edit: (m: Partial<Move>) => void; clearMove: () => void; setItem: (id: string, q: number) => void; addOther: (name: string, size: OtherItem['size']) => void; setOther: (i: number, q: number) => void; keep: (id: string) => boolean;
  mover: (id?: string | null) => Mover | undefined;
};
const Ctx = createContext<Store | null>(null);
export const useStore = () => { const s = useContext(Ctx); if (!s) throw new Error('StoreProvider is missing'); return s; };

export function StoreProvider({ children }: { children: ReactNode }) {
  const [s, set] = useState<Saved>({ place: '', move: fresh(), kept: [], blocked: [] });
  const [ready, setReady] = useState(false), [live, setLive] = useState<Mover[]>([]), [loading, setLoading] = useState(false), [failed, setFailed] = useState(false), [waking, setWaking] = useState(false), [within, setWithin] = useState(0);
  const run = useRef(0), timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (f: () => void, ms: number) => { timers.current.push(setTimeout(f, ms)); };

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => { if (v) { const p = JSON.parse(v) as Saved & { demo?: boolean }; set(p.demo ? { place: p.place, move: fresh(), kept: [], blocked: p.blocked ?? [] } : { place: p.place ?? '', move: p.move.status === 'plan' ? p.move : { ...p.move, status: 'plan', moverId: null, offer: null, messages: [] }, kept: p.kept ?? [], blocked: p.blocked ?? [] }); } }).catch(() => {}).finally(() => setReady(true));
    const t = timers.current; return () => t.forEach(clearTimeout);
  }, []);
  useEffect(() => { if (ready) AsyncStorage.setItem(KEY, JSON.stringify(s)).catch(() => {}); }, [s, ready]);

  // Browsing movers never needs a sign-in. The free server can take up to a minute to wake after
  // a quiet spell, so a first try that runs out of time is tried once more before showing an error.
  const load = useCallback(async (place: string, wide: number) => {
    const id = ++run.current; setLoading(true); setFailed(false); setWaking(false);
    for (let attempt = 0; attempt < 2; attempt++) {
      if (!place.trim()) { if (id === run.current) { setLive([]); setLoading(false); } return; }
      try { const m = await searchMovers(place, wide); if (id === run.current) { setLive(m); setLoading(false); } return; }
      catch { if (id !== run.current) return; if (attempt === 0) setWaking(true); }
    }
    if (id === run.current) { setLive([]); setFailed(true); setLoading(false); setWaking(false); }
  }, []);
  useEffect(() => { if (ready) load(s.place, within); }, [ready, s.place, within, load]);
  // Movers change their cards and prices. Coming back to the app after a minute or more fetches
  // them again, so customers see what movers last saved.
  const loadedAt = useRef(0), latest = useRef({ place: s.place, within });
  latest.current = { place: s.place, within };
  useEffect(() => { if (!loading && !failed) loadedAt.current = Date.now(); }, [loading, failed]);
  const refreshIfStale = useCallback(() => { const l = latest.current; if (Date.now() - loadedAt.current > 60_000) load(l.place, l.within); }, [load]);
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
  const movers = live.filter((m) => !s.blocked.includes(m.id));
  const value = useMemo<Store>(() => {
    const move = (f: (m: Move) => Partial<Move>) => set((p) => ({ ...p, move: { ...p.move, ...f(p.move) } }));
    return {
      ...s, ready, movers, loading, failed, waking, within, setWithin, refreshIfStale,
      search: (place) => set((p) => ({ ...p, place })), retry: () => load(s.place, within),
      block: (id) => set((p) => ({ ...p, blocked: [...new Set([...p.blocked, id])], kept: p.kept.filter((x) => x !== id) })),
      unblockAll: () => set((p) => ({ ...p, blocked: [] })),
      edit: (m) => move(() => m),
      clearMove: () => set((p) => ({ ...p, move: fresh(), place: '' })),
      setItem: (id, q) => move((m) => ({ items: { ...m.items, [id]: Math.max(0, q) } })),
      // Typed-in items: adding the same name and size again adds one more; a count of 0 removes it.
      addOther: (name, size) => move((m) => { const list = [...(m.other ?? [])], n = name.trim().slice(0, 60), i = list.findIndex((o) => o.name.toLowerCase() === n.toLowerCase() && o.size === size); if (!n) return {}; if (i >= 0) list[i] = { ...list[i], qty: Math.min(50, list[i].qty + 1) }; else if (list.length < 20) list.push({ name: n, size, qty: 1 }); return { other: list }; }),
      setOther: (i, q) => move((m) => { const list = [...(m.other ?? [])]; if (!list[i]) return {}; if (q <= 0) list.splice(i, 1); else list[i] = { ...list[i], qty: Math.min(50, q) }; return { other: list }; }),
      keep: (id) => { if (s.kept.includes(id)) { set((p) => ({ ...p, kept: p.kept.filter((x) => x !== id) })); return true; } if (s.kept.length > 2) return false; set((p) => ({ ...p, kept: [...p.kept, id] })); return true; },
      mover: (id) => movers.find((m) => m.id === id),
    };
  }, [s, ready, movers, loading, failed, waking, within, load, refreshIfStale]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
