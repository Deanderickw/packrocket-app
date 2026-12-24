import { disablePush } from './push';
import { forgetAccount } from './live';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ApiError, call, getSession, loadSession, onSession, setSession, type Role, type Session } from './api';
import { DEMO_EMAIL, DEMO_TOKEN, resetDemoMover } from './demoMover';
import { linkAccount, providerSignIn, type Provider, type Tokens } from './social';

// Customers and movers have separate accounts. Whichever screen someone signs in from,
// the server says what the account is, and the app opens that side.
export type MoverStatus = 'in_review' | 'live' | 'not_approved';
export type Account = { customer: boolean; mover: { business: string; listingId: string | null; status: MoverStatus } | null };
type MoverSignUp = { name: string; business: string; phone: string; zip: string; email: string; password: string };
type Business = { business: string; phone: string; zip: string };
type Auth = {
  ready: boolean; session: Session | null; account: Account | null;
  /** Each resolves to the side the account opened on. */
  signIn: (email: string, password: string) => Promise<Role>;
  signUp: (f: { name: string; email: string; password: string }) => Promise<Role>;
  social: (p: Provider) => Promise<Role>;
  moverSignIn: (email: string, password: string) => Promise<Role>;
  moverSignUp: (f: MoverSignUp) => Promise<Role>;
  /** Apple or Google for a business. A new mover gets `needsDetails` and finishes with finishMover. */
  moverSocial: (p: Provider) => Promise<{ role: Role; needsDetails?: undefined } | { needsDetails: Tokens; role?: undefined }>;
  finishMover: (t: Tokens, b: Business) => Promise<Role>;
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

  // Asks the server what this account is and opens that side. `prefer` breaks a tie for an older account that is both.
  const land = useCallback(async (prefer?: Role): Promise<Role> => {
    const s = getSession(); if (!s) { keep(null); return 'customer'; }
    if (s.accessToken === DEMO_TOKEN) { keep(demoAccount); return 'mover'; }
    const j = await call('/api/account');
    const a: Account = { customer: !!j.customer, mover: j.mover ?? null };
    keep(a);
    const role: Role = a.mover && a.customer ? (prefer ?? s.role) : a.mover ? 'mover' : 'customer';
    const name = role === 'mover' ? a.mover?.business || j.name : j.name;
    if (role !== s.role || (name && name !== s.name)) await setSession({ ...s, role, name: name || s.name });
    return role;
  }, []);

  useEffect(() => {
    Promise.all([loadSession(), AsyncStorage.getItem(ACCOUNT).catch(() => null)]).then(([s, a]) => {
      set(s); if (s && a) { try { setAcc(JSON.parse(a)); } catch { /* ignore */ } }
      setReady(true);
      if (s) land().catch(() => {});
    });
    return onSession((s) => { set(s); if (!s) keep(null); });
  }, [land]);

  const value = useMemo<Auth>(() => {
    const start = async (t: Tokens, prefer: Role) => {
      await setSession({ role: prefer, email: t.email, name: t.name, accessToken: t.accessToken, refreshToken: t.refreshToken });
      return land(prefer);
    };
    const password = async (email: string, pw: string, prefer: Role) => {
      const j = await call('/api/login', { body: { email: email.trim().toLowerCase(), password: pw } });
      return start({ email: j.email, name: '', accessToken: j.accessToken || '', refreshToken: j.refreshToken || '' }, prefer);
    };
    return {
      ready, session, account, refresh: async () => { await land(); },
      signIn: (email, pw) => password(email, pw, 'customer'),
      moverSignIn: (email, pw) => password(email, pw, 'mover'),
      signUp: async (f) => {
        await call('/api/customer/signup', { body: { fullName: f.name.trim(), email: f.email.trim(), password: f.password } });
        return password(f.email, f.password, 'customer');
      },
      social: async (p) => {
        const t = await providerSignIn(p), j = await linkAccount(t, { unified: true });
        return start({ ...t, name: j.name || t.name }, 'customer');
      },
      moverSignUp: async (f) => {
        const phone = e164(f.phone);
        if (!phone) throw new ApiError('Enter a 10-digit US phone number.', 400);
        if (!/^\d{5}$/.test(f.zip.trim())) throw new ApiError('Enter your 5-digit ZIP code.', 400);
        await call('/api/signup', { body: { fullName: f.name.trim(), businessName: f.business.trim(), email: f.email.trim(), phoneE164: phone, zipCode: f.zip.trim(), password: f.password, plan: 'Free' } });
        return password(f.email, f.password, 'mover');
      },
      moverSocial: async (p) => {
        const t = await providerSignIn(p), j = await linkAccount(t, { role: 'mover' });
        if (j.needsDetails) return { needsDetails: { ...t, name: j.name || t.name } };
        return { role: await start({ ...t, name: j.name || t.name }, 'mover') };
      },
      finishMover: async (t, b) => {
        const phone = e164(b.phone);
        if (!b.business.trim()) throw new ApiError('Add your business name.', 400);
        if (!phone) throw new ApiError('Enter a 10-digit US phone number.', 400);
        if (!/^\d{5}$/.test(b.zip.trim())) throw new ApiError('Enter your 5-digit ZIP code.', 400);
        const j = await linkAccount(t, { role: 'mover', businessName: b.business.trim(), phoneE164: phone, zipCode: b.zip.trim() });
        if (j.needsDetails) throw new ApiError('Add your business name, phone and 5-digit ZIP.', 400);
        return start({ ...t, name: j.name }, 'mover');
      },
      tryMover: async () => { resetDemoMover(); keep(demoAccount); await setSession({ role: 'mover', email: DEMO_EMAIL, name: 'Otter & Sons (sample)', accessToken: DEMO_TOKEN, refreshToken: '' }); },
      signOut: async () => { const was = session?.email; await disablePush(); await setSession(null); if (was) await forgetAccount(was); },
      deleteAccount: async () => {
        const s = getSession(); if (!s) return;
        await disablePush();
        if (s.accessToken !== DEMO_TOKEN) await call('/api/account/delete', { body: {} });
        await setSession(null);
      },
      resetPassword: async (email) => { await call('/api/forgot-password', { body: { email: email.trim() } }); },
    };
  }, [ready, session, account, land]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
