import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';
import { API, ApiError, friendly } from './api';

// Public project address and publishable key. They only allow what the
// database rules allow; secret keys stay on the server.
const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? 'https://gnwhycyxeglyctvfosny.supabase.co';
const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_KEY ?? 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdud2h5Y3l4ZWdseWN0dmZvc255Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE5MjcxMzMsImV4cCI6MjA3NzUwMzEzM30.r8JZZpziNI3rpC09CVsceWmjw-Z7CXZeIZB0CermNpw';

// Only used for the sign-in handshake. Our own session store keeps the tokens.
const memory = new Map<string, string>();
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { flowType: 'pkce', autoRefreshToken: false, persistSession: true, detectSessionInUrl: false, storage: { getItem: async (k) => memory.get(k) ?? null, setItem: async (k, v) => { memory.set(k, v); }, removeItem: async (k) => { memory.delete(k); } } },
});
WebBrowser.maybeCompleteAuthSession();

export type Provider = 'apple' | 'google';
export type Tokens = { email: string; name: string; accessToken: string; refreshToken: string };
export class Cancelled extends Error {}

export const appleAvailable = () => Platform.OS === 'ios' ? AppleAuthentication.isAvailableAsync().catch(() => false) : Promise.resolve(false);

async function apple(): Promise<Tokens> {
  let cred: AppleAuthentication.AppleAuthenticationCredential;
  try {
    cred = await AppleAuthentication.signInAsync({ requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME, AppleAuthentication.AppleAuthenticationScope.EMAIL] });
  } catch (e: any) { if (e?.code === 'ERR_REQUEST_CANCELED') throw new Cancelled(); throw new ApiError("Sign in with Apple didn't work. Try again.", 0); }
  if (!cred.identityToken) throw new ApiError("Sign in with Apple didn't work. Try again.", 0);
  const { data, error } = await supabase.auth.signInWithIdToken({ provider: 'apple', token: cred.identityToken });
  if (error || !data.session) throw new ApiError(error?.message?.includes('not enabled') ? "Sign in with Apple isn't switched on yet." : "Sign in with Apple didn't work. Try again.", 0);
  // Apple shares the name only the first time, so pass it on now.
  const name = [cred.fullName?.givenName, cred.fullName?.familyName].filter(Boolean).join(' ');
  return { email: data.session.user.email ?? '', name, accessToken: data.session.access_token, refreshToken: data.session.refresh_token };
}

async function google(): Promise<Tokens> {
  const redirectTo = AuthSession.makeRedirectUri({ path: 'auth-callback' });
  const { data, error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo, skipBrowserRedirect: true, queryParams: { prompt: 'select_account' } } });
  if (error || !data.url) throw new ApiError("Sign in with Google isn't switched on yet.", 0);
  const r = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (r.type !== 'success') throw new Cancelled();
  const u = new URL(r.url), code = u.searchParams.get('code');
  if (!code) throw new ApiError(u.searchParams.get('error_description') || "Sign in with Google didn't work. Try again.", 0);
  const ex = await supabase.auth.exchangeCodeForSession(code);
  if (ex.error || !ex.data.session) throw new ApiError("Sign in with Google didn't work. Try again.", 0);
  const s = ex.data.session, meta = s.user.user_metadata ?? {};
  return { email: s.user.email ?? '', name: String(meta.full_name || meta.name || ''), accessToken: s.access_token, refreshToken: s.refresh_token };
}

export const providerSignIn = (p: Provider) => (p === 'apple' ? apple() : google());

// Tells the PackRocket server who signed in, so it can find or make the account.
export async function linkAccount(t: Tokens, body: Record<string, unknown>) {
  let res: Response;
  try { res = await fetch(API + '/api/session/social', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + t.accessToken }, body: JSON.stringify({ fullName: t.name, ...body }) }); }
  catch { throw new ApiError("Can't reach PackRocket. Check your connection and try again.", 0); }
  const j = await res.json().catch(() => ({}));
  if (!res.ok || j.ok === false) throw new ApiError(friendly(res.status, j), res.status, j.code);
  return j as { role: 'customer' | 'mover'; email: string; name: string; needsDetails?: boolean };
}
