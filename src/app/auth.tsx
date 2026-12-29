import { call } from '../lib/api';
import { passwordOk } from '../lib/password';
import type { ServiceId } from '../lib/services';
import { PasswordRules } from '../ui/PasswordRules';
import { ServicePicker } from '../ui/ServicePicker';
import { router, useLocalSearchParams } from 'expo-router';
import * as AppleAuthentication from 'expo-apple-authentication';
import { useEffect, useState, type ReactNode } from 'react';
import { SvgXml } from 'react-native-svg';
import { KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, View } from 'react-native';
import { useAuth } from '../lib/auth';
import type { Role } from '../lib/api';
import { LEGAL_VERSION } from '../lib/legal';
import { appleAvailable, Cancelled, type Provider, type Tokens } from '../lib/social';
import { useStore } from '../lib/store';
import { back, Btn, H, Icon, Round, T, useTopGap } from '../ui/kit';
import { ErrorLine, Field } from '../ui/form';
import { C, R } from '../ui/theme';

const G = '<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';

// Customers sign in here by default. `as=mover` is the separate mover sign-in and registration.
// Whichever one is used, the account's role decides where the app goes next.
const WHY: Record<string, [string, string]> = {
  send: ['Sign in or sign up to send your request', 'No account yet? Continue below and we’ll create a free one. Your list, date and addresses stay just as they are.'],
  book: ['Sign in or sign up to connect', 'No account yet? Continue below and we’ll create a free one. Your mover and offer stay just as they are.'],
};
export default function Auth() {
  const p = useLocalSearchParams<{ as?: string; why?: string; mode?: string; next?: string }>(), mover = p.as === 'mover', a = useAuth();
  const [mode, setMode] = useState<'in' | 'up' | null>(p.mode === 'up' ? 'up' : mover ? 'in' : null), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [note, setNote] = useState('');
  const [f, setF] = useState({ name: '', business: '', phone: '', zip: '', email: '', password: '', code: '' }), set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v, ...(k === 'email' && v.trim() !== f.email.trim() ? { code: '' } : {}) });
  // Email signups prove they own the address with a 6-digit code before the account is made.
  const [codeFor, setCodeFor] = useState(''), codeSent = !!codeFor && codeFor === f.email.trim().toLowerCase();
  const sendCode = () => run(async () => { await call('/api/signup/code', { body: { email: f.email.trim() } }); setCodeFor(f.email.trim().toLowerCase()); setNote(`We emailed a 6-digit code to ${f.email.trim()}.`); });
  const [tried, setTried] = useState(false), [apple, setApple] = useState(false), [pending, setPending] = useState<Tokens | null>(null), [services, setServices] = useState<ServiceId[]>([]);
  useEffect(() => { appleAvailable().then(setApple); }, []);
  const up = mode === 'up';

  const open = (role: Role) => {
    if (role === 'mover') {
      if (router.canDismiss()) router.dismissAll(); router.replace('/pro');
      // Signed in from a "View request" link: open that request.
      if (p.next && /^\/job\/[0-9a-f-]{36}$/i.test(p.next)) { const next = p.next; setTimeout(() => router.push(next as any), 0); }
      return;
    }
    if (mover) { router.dismissAll(); router.replace('/'); } else back();
  };
  const run = async (f: () => Promise<Role | void>) => { setBusy(true); setErr(''); try { const r = await f(); if (r) { recordLegal(r); open(r); } } catch (e: any) { if (!(e instanceof Cancelled)) setErr(e.message); } setBusy(false); };
  const social = (x: Provider) => run(async () => { if (!mover) return a.social(x); const r = await a.moverSocial(x); if (r.needsDetails) { setPending(r.needsDetails); return; } return r.role; });
  // A new mover's services are saved right after their account is made. If that save fails they
  // can still pick them later on their profile, so it never blocks signing up.
  const withServices = async (make: () => Promise<Role>) => { const r = await make(); if (services.length) await call('/api/mover/services', { method: 'PUT', body: { ids: services } }).catch(() => {}); return r; };
  const submit = () => run(() => mover ? (up ? withServices(() => a.moverSignUp(f)) : a.moverSignIn(f.email, f.password)) : (up ? a.signUp(f) : a.signIn(f.email, f.password)));
  const forgot = () => router.push({ pathname: '/reset-password', params: { email: f.email.trim() } });
  const swap = () => router.replace({ pathname: '/auth', params: mover ? {} : { as: 'mover' } });

  // A new mover who used Apple or Google adds their business here.
  if (pending) return <Shell><H size={30}>About your business</H><T color={C.mut} style={{ marginTop: -6 }}>Signed in as {pending.email}. Customers see your business name. Your phone stays private until a customer connects with you.</T>
    <Field label="Business name" value={f.business} onChange={set('business')} auto="organization" />
    <Field label="Business phone" value={f.phone} onChange={set('phone')} phone />
    <Field label="ZIP code you work from" value={f.zip} onChange={(v) => set('zip')(v.replace(/\D/g, '').slice(0, 5))} keyboard="number-pad" auto="postal-code" />
    <T size={15} bold style={{ marginTop: 4 }}>What services do you offer?</T><T size={14} color={C.mut} style={{ marginTop: -8 }}>Customers looking for these find you. You can change them anytime.</T>
    <ServicePicker value={services} onChange={setServices} />
    <ErrorLine text={err} />
    <Btn title={busy ? 'One moment' : 'Create my mover account'} disabled={busy || !f.business.trim() || f.phone.replace(/\D/g, '').length < 10 || f.zip.length < 5} onPress={() => run(() => withServices(() => a.finishMover(pending, f)))} />
  </Shell>;

  const [title, sub] = mover ? (up ? ['Join PackRocket as a mover', 'Free to join, no subscription. Customers near you send requests and you answer with your price.'] : ['Mover sign in', 'Requests, messages and your profile.'])
    : WHY[p.why ?? ''] ?? ['Sign in or sign up', 'New to PackRocket? Continue with Apple, Google or email and we’ll create your free account. What you planned so far comes with you.'];
  // What's missing, so the button can say so instead of doing nothing.
  const need: Record<string, string> = {};
  if (up && f.name.trim().length < 2) need.name = 'Add your name.';
  if (up && mover && !f.business.trim()) need.business = 'Add your business name.';
  if (up && mover && f.phone.replace(/\D/g, '').length < 10) need.phone = 'Add a 10-digit phone number.';
  if (up && mover && f.zip.length !== 5) need.zip = 'Add your 5-digit ZIP code.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) need.email = 'Add a valid email address.';
  if (up ? !passwordOk(f.password) : !f.password) need.password = up ? 'Your password needs 8+ characters, a letter and a number.' : 'Add your password.';
  const ok = Object.keys(need).length === 0, show = (k: string) => (tried ? need[k] : undefined);
  const go = () => { if (!ok) { setTried(true); return; } if (up && !codeSent) { sendCode(); return; } if (up && f.code.replace(/\D/g, '').length !== 6) { setErr('Enter the 6-digit code from your email.'); return; } submit(); };
  return <Shell>
    <H size={30}>{title}</H><T color={C.mut} style={{ marginTop: -6 }}>{sub}</T>
    {apple && <AppleAuthentication.AppleAuthenticationButton buttonType={up ? AppleAuthentication.AppleAuthenticationButtonType.SIGN_UP : AppleAuthentication.AppleAuthenticationButtonType.CONTINUE} buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK} cornerRadius={R.m} style={{ height: 52, marginTop: 6 }} onPress={() => !busy && social('apple')} />}
    <Pressable accessibilityRole="button" accessibilityLabel="Continue with Google" disabled={busy} onPress={() => social('google')} style={({ pressed }) => ({ height: 52, borderRadius: R.m, borderWidth: 1, borderColor: C.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: pressed ? C.fill : C.bg })}><SvgXml xml={G} width={20} height={20} /><T bold size={17}>Continue with Google</T></Pressable>
    {!mode ? <Btn kind="outline" title="Sign in with email" onPress={() => setMode('in')} />
      : <><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 2 }}><View style={{ flex: 1, height: 1, backgroundColor: C.line }} /><T size={14} color={C.mut}>{up ? 'Or create an account with email' : 'Or use email'}</T><View style={{ flex: 1, height: 1, backgroundColor: C.line }} /></View>
        {up && <Field label="Your name" value={f.name} onChange={set('name')} auto="name" textContentType="name" error={show('name')} />}
        {up && mover && <><Field label="Business name" value={f.business} onChange={set('business')} auto="organization" error={show('business')} /><Field label="Business phone" value={f.phone} onChange={set('phone')} phone hint="Customers see it only after they connect with you." error={show('phone')} /><Field label="ZIP code you work from" value={f.zip} onChange={(v) => set('zip')(v.replace(/\D/g, '').slice(0, 5))} keyboard="number-pad" auto="postal-code" error={show('zip')} /></>}
        <Field label="Email" value={f.email} onChange={set('email')} keyboard="email-address" autoCapitalize="none" auto="email" textContentType="emailAddress" error={show('email')} />
        <Field label="Password" value={f.password} onChange={set('password')} secure autoCapitalize="none" auto={up ? 'new-password' : 'current-password'} textContentType={up ? 'newPassword' : 'password'} returnKeyType="go" onSubmitEditing={go} error={show('password')} />
        {up && <PasswordRules value={f.password} />}
        {up && codeSent && <><Field label="6-digit code from your email" value={f.code} onChange={(v) => set('code')(v.replace(/\D/g, '').slice(0, 6))} keyboard="number-pad" auto="one-time-code" textContentType="oneTimeCode" /><Pressable accessibilityRole="button" disabled={busy} onPress={sendCode} style={{ height: 44, justifyContent: 'center', marginTop: -8 }}><T bold color={C.ink2}>Send a new code</T></Pressable></>}
        {up && mover && <><T size={15} bold style={{ marginTop: 4 }}>What services do you offer?</T><T size={14} color={C.mut} style={{ marginTop: -8 }}>Customers looking for these find you. You can change them anytime.</T><ServicePicker value={services} onChange={setServices} /></>}
        <ErrorLine text={err} />{!!note && <T color={C.green} bold>{note}</T>}
        <Btn title={busy ? 'One moment' : up ? (!codeSent ? 'Email me a code' : mover ? 'Create mover account' : 'Create account') : 'Sign in'} disabled={busy} onPress={go} />
        {!up && <Pressable accessibilityRole="button" onPress={forgot} style={{ height: 44, justifyContent: 'center' }}><T bold color={C.ink2}>Forgot password?</T></Pressable>}</>}
    {!mode && <ErrorLine text={err} />}
    <Pressable accessibilityRole="button" onPress={() => { setMode(up ? 'in' : 'up'); setErr(''); }} style={{ height: 44, justifyContent: 'center' }}><T>{up ? 'Already have an account? ' : mover ? 'Don’t have a mover account? ' : 'Don’t have an account? '}<T bold color={C.green}>{up ? 'Sign in' : mover ? 'Join as a mover' : 'Sign up'}</T></T></Pressable>
    <T size={13} color={C.mut}>{mode === 'in' ? 'By signing in, you agree to' : 'By creating an account, you agree to'} PackRocket's <T size={13} bold color={C.green} accessibilityRole="link" onPress={() => router.push('/legal/terms')}>Terms of Service</T> and acknowledge our <T size={13} bold color={C.green} accessibilityRole="link" onPress={() => router.push('/legal/privacy')}>Privacy Policy</T>.</T>
    <Pressable accessibilityRole="button" onPress={swap} style={({ pressed }) => ({ marginTop: 18, borderTopWidth: 1, borderColor: C.line, paddingTop: 16, flexDirection: 'row', alignItems: 'center', gap: 12, opacity: pressed ? 0.6 : 1 })}>
      <Icon name={mover ? 'home' : 'truck'} color={C.ink2} /><View style={{ flex: 1 }}><T bold>{mover ? 'Planning a move?' : 'Sign in as a mover'}</T><T size={14} color={C.mut}>{mover ? 'Use a customer account instead' : 'Movers have their own account and dashboard'}</T></View><Icon name="chev" size={18} color={C.faint} /></Pressable>
  </Shell>;
}
// Records which version of the Terms and Privacy Policy this account agreed to, and when.
// Kept once per version; a failure never blocks signing in.
function recordLegal(role: Role) { call('/api/legal/accept', { body: { role, version: LEGAL_VERSION } }).catch(() => {}); }
function Shell({ children }: { children: ReactNode }) {
  const topGap = useTopGap(16);
  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: C.bg }}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingTop: topGap, gap: 14, paddingBottom: 40 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}><Round icon="close" label="Close" onPress={back} /></View>{children}
    </ScrollView></KeyboardAvoidingView>;
}
