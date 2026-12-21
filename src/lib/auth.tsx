import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ApiError, call, getSession, loadSession, onSession, setSession, type Role, type Session } from './api';
import { DEMO_EMAIL, DEMO_TOKEN, resetDemoMover } from './demoMover';
import { linkAccount, providerSignIn, type Provider, type Tokens } from './social';

type SignUp = { name: string; email: string; password: string; business?: string; phone?: string; zip?: string };
type Auth = {
  ready: boolean; session: Session | null; welcomed: boolean; setWelcomed: () => void;
  signIn: (role: Role, email: string, password: string) => Promise<void>;
  signUp: (role: Role, f: SignUp) => Promise<void>;
  /** Apple or Google. Resolves to the tokens and whether a new mover still has to add business details. */
  social: (role: Role, p: Provider) => Promise<{ tokens: Tokens; needsDetails: boolean }>;
  finishMover: (t: Tokens, d: { business: string; phone: string; zip: string }) => Promise<void>;
  /** Mover side with sample customers, no account. */
  tryMover: () => Promise<void>;
  signOut: () => Promise<void>; deleteAccount: () => Promise<void>; resetPassword: (email: string) => Promise<void>;
};
const Ctx = createContext<Auth | null>(null);
export const useAuth = () => { const a = useContext(Ctx); if (!a) throw new Error('AuthProvider is missing'); return a; };
const WELCOMED = 'packrocket.welcomed';
const e164 = (p: string) => { const d = p.replace(/\D/g, ''); return d.length === 10 ? '+1' + d : d.length === 11 && d[0] === '1' ? '+' + d : ''; };

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false), [session, set] = useState<Session | null>(null), [welcomed, setW] = useState(false);
  useEffect(() => {
    Promise.all([loadSession(), AsyncStorage.getItem(WELCOMED).catch(() => null)]).then(([s, w]) => { set(s); setW(!!w || !!s); setReady(true); });
    return onSession(set);
  }, []);
  const value = useMemo<Auth>(() => {
    const signIn: Auth['signIn'] = async (role, email, password) => {
      const em = email.trim().toLowerCase();
      if (role === 'customer') {
        const j = await call('/api/customer/login', { body: { email: em, password } });
        await setSession({ role, email: j.customer.email, name: j.customer.fullName || '', accessToken: j.accessToken || '', refreshToken: j.refreshToken || '' });
      } else {
        const j = await call('/api/login', { body: { email: em, password } });
        await setSession({ role, email: j.email, name: '', accessToken: j.accessToken || '', refreshToken: j.refreshToken || '' });
        try {
          const d = await call('/api/mover-dashboard', { query: { email: j.email } });
          await setSession({ ...getSession()!, name: d.mover?.business_name || d.mover?.full_name || '' });
        } catch (e) {
          await setSession(null);
          throw e instanceof ApiError && e.status === 404 ? new ApiError("There's no mover account for this email. Sign up as a mover, or choose I'm moving.", 404) : e;
        }
      }
      AsyncStorage.setItem(WELCOMED, '1').catch(() => {}); setW(true);
    };
    const done = async (role: Role, t: Tokens, name: string) => {
      await setSession({ role, email: t.email, name: name || t.name, accessToken: t.accessToken, refreshToken: t.refreshToken });
      AsyncStorage.setItem(WELCOMED, '1').catch(() => {}); setW(true);
    };
    return {
      ready, session, welcomed, signIn,
      social: async (role, p) => {
        const tokens = await providerSignIn(p), j = await linkAccount(tokens, { role });
        if (j.needsDetails) return { tokens, needsDetails: true };
        await done(role, tokens, j.name); return { tokens, needsDetails: false };
      },
      finishMover: async (t, d) => {
        const phone = e164(d.phone);
        if (!phone) throw new ApiError('Enter a 10-digit US phone number.', 400);
        const j = await linkAccount(t, { role: 'mover', businessName: d.business.trim(), phoneE164: phone, zipCode: d.zip.trim() });
        if (j.needsDetails) throw new ApiError('Add your business name, phone and 5-digit ZIP.', 400);
        await done('mover', t, j.name);
      },
      setWelcomed: () => { setW(true); AsyncStorage.setItem(WELCOMED, '1').catch(() => {}); },
      signUp: async (role, f) => {
        if (role === 'customer') await call('/api/customer/signup', { body: { fullName: f.name, email: f.email.trim(), password: f.password } });
        else {
          const phone = e164(f.phone ?? '');
          if (!phone) throw new ApiError('Enter a 10-digit US phone number.', 400);
          await call('/api/signup', { body: { fullName: f.name, businessName: f.business, email: f.email.trim(), phoneE164: phone, zipCode: f.zip, password: f.password, plan: 'Free' } });
        }
        await signIn(role, f.email, f.password);
      },
      tryMover: async () => { resetDemoMover(); await setSession({ role: 'mover', email: DEMO_EMAIL, name: 'Otter & Sons (sample)', accessToken: DEMO_TOKEN, refreshToken: '' }); AsyncStorage.setItem(WELCOMED, '1').catch(() => {}); setW(true); },
      signOut: () => setSession(null),
      deleteAccount: async () => {
        const s = getSession(); if (!s) return;
        await call(s.role === 'customer' ? '/api/customer/delete-account' : '/api/mover/delete-account', { body: { email: s.email } });
        await setSession(null);
      },
      resetPassword: async (email) => { await call('/api/forgot-password', { body: { email: email.trim() } }); },
    };
  }, [ready, session, welcomed]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
