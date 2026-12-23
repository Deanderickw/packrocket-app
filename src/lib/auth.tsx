import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ApiError, call, getSession, loadSession, onSession, setSession, type Role, type Session } from './api';
import { DEMO_EMAIL, DEMO_TOKEN, resetDemoMover } from './demoMover';
import { linkAccount, providerSignIn, type Provider } from './social';

// One PackRocket account can plan moves and run a moving business.
// `session.role` is the side the person is looking at right now.
export type MoverStatus = 'in_review' | 'live' | 'not_approved';
export type Account = { customer: boolean; mover: { business: string; listingId: string | null; status: MoverStatus } | null };
type Business = { business: string; phone: string; zip: string };
type Auth = {
  ready: boolean; session: Session | null; account: Account | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (f: { name: string; email: string; password: string }) => Promise<void>;
  social: (p: Provider) => Promise<void>;
  /** Turns on the mover side of the signed-in account. New movers wait for review before customers see them. */
  becomeMover: (b: Business) => Promise<void>;
  switchTo: (side: Role) => Promise<void>;
  refresh: () => Promise<void>;
  /** Mover side with sample customers, no account. */
  tryMover: () => Promise<void>;
  signOut: () => Promise<void>; deleteAccount: () => Promise<void>; resetPassword: (email: string) => Promise<void>;
};
const Ctx = createContext<Auth | null>(null);
export const useAuth = () => { const a = useContext(Ctx); if (!a) throw new Error('AuthProvider is missing'); return a; };
const ACCOUNT = 'packrocket.account';
export const e164 = (p: string) => { const d = p.replace(/\D/g, ''); return d.length === 10 ? '+1' + d : d.length === 11 && d[0] === '1' ? '+' + d : ''; };
const demoAccount: Account = { customer: false, mover: { business: 'Otter & Sons (sample)', listingId: 'demo', status: 'live' } };

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false), [session, set] = useState<Session | null>(null), [account, setAcc] = useState<Account | null>(null);
  const keep = (a: Account | null) => { setAcc(a); if (a) AsyncStorage.setItem(ACCOUNT, JSON.stringify(a)).catch(() => {}); else AsyncStorage.removeItem(ACCOUNT).catch(() => {}); };

  // Asks the server which sides this account has. Picks the side to land on when `land` is set.
  const refresh = useCallback(async (land = false) => {
    const s = getSession(); if (!s) return keep(null);
    if (s.accessToken === DEMO_TOKEN) return keep(demoAccount);
    const j = await call('/api/account');
    const a: Account = { customer: !!j.customer, mover: j.mover ?? null };
    keep(a);
    const role: Role = land ? (a.mover && !a.customer ? 'mover' : 'customer') : s.role === 'mover' && !a.mover ? 'customer' : s.role;
    const name = role === 'mover' ? a.mover?.business || j.name : j.name;
    if (role !== s.role || (name && name !== s.name)) await setSession({ ...s, role, name: name || s.name });
  }, []);

  useEffect(() => {
    Promise.all([loadSession(), AsyncStorage.getItem(ACCOUNT).catch(() => null)]).then(([s, a]) => {
      set(s); if (s && a) { try { setAcc(JSON.parse(a)); } catch { /* ignore */ } }
      setReady(true);
      if (s) refresh().catch(() => {});
    });
    return onSession((s) => { set(s); if (!s) keep(null); });
  }, [refresh]);

  const value = useMemo<Auth>(() => {
    const start = async (t: { email: string; name: string; accessToken: string; refreshToken: string }) => {
      await setSession({ role: 'customer', email: t.email, name: t.name, accessToken: t.accessToken, refreshToken: t.refreshToken });
      await refresh(true);
    };
    const signIn: Auth['signIn'] = async (email, password) => {
      const j = await call('/api/login', { body: { email: email.trim().toLowerCase(), password } });
      await start({ email: j.email, name: '', accessToken: j.accessToken || '', refreshToken: j.refreshToken || '' });
    };
    return {
      ready, session, account, signIn, refresh: () => refresh(),
      signUp: async (f) => {
        await call('/api/customer/signup', { body: { fullName: f.name.trim(), email: f.email.trim(), password: f.password } });
        await signIn(f.email, f.password);
      },
      social: async (p) => {
        const t = await providerSignIn(p), j = await linkAccount(t, { unified: true });
        await start({ ...t, name: j.name || t.name });
      },
      becomeMover: async (b) => {
        const phone = e164(b.phone);
        if (!b.business.trim()) throw new ApiError('Add your business name.', 400);
        if (!phone) throw new ApiError('Enter a 10-digit US phone number.', 400);
        if (!/^\d{5}$/.test(b.zip.trim())) throw new ApiError('Enter your 5-digit ZIP code.', 400);
        const j = await call('/api/account/mover', { body: { businessName: b.business.trim(), phoneE164: phone, zipCode: b.zip.trim() } });
        keep({ customer: !!j.customer, mover: j.mover });
        await setSession({ ...getSession()!, role: 'mover', name: j.mover?.business || b.business.trim() });
      },
      switchTo: async (side) => {
        const s = getSession(); if (!s || s.role === side) return;
        if (side === 'customer' && !account?.customer) { const j = await call('/api/account/customer', { body: {} }); keep({ customer: true, mover: j.mover }); }
        if (side === 'mover' && !account?.mover) throw new ApiError('Set up your business first.', 400);
        await setSession({ ...s, role: side, name: side === 'mover' ? account?.mover?.business || s.name : s.name });
      },
      tryMover: async () => { resetDemoMover(); keep(demoAccount); await setSession({ role: 'mover', email: DEMO_EMAIL, name: 'Otter & Sons (sample)', accessToken: DEMO_TOKEN, refreshToken: '' }); },
      signOut: () => setSession(null),
      deleteAccount: async () => {
        const s = getSession(); if (!s) return;
        if (s.accessToken !== DEMO_TOKEN) await call('/api/account/delete', { body: {} });
        await setSession(null);
      },
      resetPassword: async (email) => { await call('/api/forgot-password', { body: { email: email.trim() } }); },
    };
  }, [ready, session, account, refresh]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
