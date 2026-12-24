import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { DEMO_TOKEN, demoCall } from './demoMover';

export const API = process.env.EXPO_PUBLIC_API_URL ?? 'https://packrocket-api.onrender.com';
export type Role = 'customer' | 'mover';
export type Session = { role: Role; email: string; name: string; accessToken: string; refreshToken: string };

// Sign-in tokens live in the iPhone keychain. The web preview has no keychain, so it falls back to storage.
const KEY = 'packrocket.session';
const store = Platform.OS === 'web'
  ? { get: (k: string) => AsyncStorage.getItem(k), set: (k: string, v: string) => AsyncStorage.setItem(k, v), del: (k: string) => AsyncStorage.removeItem(k) }
  : { get: (k: string) => SecureStore.getItemAsync(k), set: (k: string, v: string) => SecureStore.setItemAsync(k, v), del: (k: string) => SecureStore.deleteItemAsync(k) };

let current: Session | null = null;
const listeners = new Set<(s: Session | null) => void>();
export const getSession = () => current;
export const onSession = (f: (s: Session | null) => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export async function loadSession() { try { const v = await store.get(KEY); current = v ? JSON.parse(v) : null; } catch { current = null; } return current; }
export async function setSession(s: Session | null) {
  current = s; listeners.forEach((f) => f(s));
  try { if (s) await store.set(KEY, JSON.stringify(s)); else await store.del(KEY); } catch { /* storage can fail on some devices; the session still works until the app closes */ }
}

export class ApiError extends Error { constructor(message: string, public status: number, public code?: string) { super(message); } }

// Turns a failed server reply into a message a person can act on. The status is kept in the
// message's tail so a screenshot tells us what actually failed.
export function friendly(status: number, j: any, path = ''): string {
  // A reply that names what went wrong (it has a code) says it best, whatever the status.
  if (j?.error && j?.code && j.code !== 'SIGN_IN_REQUIRED') return j.error;
  if (j?.error && status < 500 && status !== 404) {
    if (path === '/api/login' && /incorrect|invalid/i.test(j.error))
      return 'That email and password don’t match. If you joined with Apple or Google, use that button instead.';
    return j.error;
  }
  if (status === 404) return `PackRocket couldn’t finish signing you in. The server is missing a step it needs. Please try again later. (Code 404)`;
  if (status === 429) return 'Too many tries. Wait a minute, then try again.';
  if (status === 502 || status === 503 || status === 504) return 'PackRocket is starting up. Give it a minute, then try again.';
  if (status >= 500) return `PackRocket hit a problem on our end. Please try again in a minute. (Code ${status})`;
  return `Something didn’t work. Please try again. (Code ${status})`;
}

async function refresh() {
  const s = current;
  if (!s?.refreshToken) return false;
  try {
    const r = await fetch(API + '/api/session/refresh', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ refreshToken: s.refreshToken }) });
    const j = await r.json();
    if (!r.ok || !j.ok) return false;
    await setSession({ ...s, accessToken: j.accessToken, refreshToken: j.refreshToken });
    return true;
  } catch { return false; }
}

type Opts = { method?: string; body?: object; form?: FormData; query?: Record<string, string> };
export async function call<T = any>(path: string, opts: Opts = {}, retried = false): Promise<T> {
  if (current?.accessToken === DEMO_TOKEN) {
    try { return await demoCall(path, opts); } catch (e: any) { throw new ApiError(e.message, e.status ?? 400); }
  }
  const qs = Object.entries(opts.query ?? {}).map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&');
  const headers: Record<string, string> = {};
  if (current?.accessToken) headers.authorization = 'Bearer ' + current.accessToken;
  let body: BodyInit | undefined;
  if (opts.form) body = opts.form as unknown as BodyInit;
  else if (opts.body) { headers['content-type'] = 'application/json'; body = JSON.stringify(opts.body); }
  // The server can take up to a minute to wake up after a quiet spell.
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 60000);
  let res: Response;
  try { res = await fetch(API + path + (qs ? '?' + qs : ''), { method: opts.method ?? (body ? 'POST' : 'GET'), headers, body, signal: ctl.signal }); }
  catch { throw new ApiError("Can't reach PackRocket. Check your connection and try again.", 0); }
  finally { clearTimeout(timer); }
  let j: any = {};
  try { j = await res.json(); } catch { /* not JSON */ }
  if (res.status === 401 && j.code === 'SIGN_IN_REQUIRED' && current) {
    if (!retried && await refresh()) return call<T>(path, opts, true);
    await setSession(null);
  }
  if (!res.ok || j.ok === false) throw new ApiError(friendly(res.status, j, path), res.status, j.code);
  return j as T;
}
