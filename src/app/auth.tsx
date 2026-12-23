import { router, useLocalSearchParams } from 'expo-router';
import * as AppleAuthentication from 'expo-apple-authentication';
import { useEffect, useState } from 'react';
import { SvgXml } from 'react-native-svg';
import { KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, View } from 'react-native';
import { useAuth } from '../lib/auth';
import { useStore } from '../lib/store';
import { PRIVACY_URL, TERMS_URL } from '../lib/links';
import { appleAvailable, Cancelled, type Provider } from '../lib/social';
import { back, Btn, H, Round, T } from '../ui/kit';
import { ErrorLine, Field } from '../ui/form';
import { C } from '../ui/theme';

const G = '<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';

// One sign-in for everyone. `then=mover` continues to the mover setup; otherwise it returns to where they were.
const TITLES: Record<string, [string, string]> = {
  send: ['Sign in to send your request', 'Your stuff list, date and addresses come with you.'],
  book: ['Sign in to book', 'Your mover and offer stay just as they are.'],
  mover: ['Join PackRocket as a mover', 'Free to join. Sign in first, then add your business.'],
};
export default function Auth() {
  const p = useLocalSearchParams<{ then?: string; why?: string }>(), a = useAuth(), { setDemo, demo } = useStore();
  const [mode, setMode] = useState<'up' | 'in' | null>(null), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [note, setNote] = useState('');
  const [f, setF] = useState({ name: '', email: '', password: '' }), set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  const [apple, setApple] = useState(false);
  useEffect(() => { appleAvailable().then(setApple); }, []);
  const [title, sub] = TITLES[p.why ?? p.then ?? ''] ?? ['Sign in to PackRocket', 'One account to plan your move, or to run your moving business.'];
  const after = () => {
    if (demo) setDemo(false);
    if (p.then === 'mover') { router.dismissAll(); router.replace('/join'); return; }
    back();
  };
  const run = async (f: () => Promise<void>) => { setBusy(true); setErr(''); try { await f(); after(); } catch (e: any) { if (!(e instanceof Cancelled)) setErr(e.message); } setBusy(false); };
  const social = (x: Provider) => run(() => a.social(x));
  const up = mode === 'up', ok = f.email.includes('@') && f.password.length >= (up ? 8 : 1) && (!up || f.name.trim().length > 1);
  const forgot = async () => { if (!f.email.includes('@')) return setErr('Enter your email first.'); try { await a.resetPassword(f.email); setNote('Check your email for a link to reset your password.'); setErr(''); } catch (e: any) { setErr(e.message); } };
  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: '#fff' }}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingTop: 22, gap: 14, paddingBottom: 40 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}><Round icon="close" label="Close" onPress={back} /></View>
      <H size={32}>{title}</H><T color={C.mut} style={{ marginTop: -6 }}>{sub}</T>
      {apple && <AppleAuthentication.AppleAuthenticationButton buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE} buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK} cornerRadius={16} style={{ height: 54, marginTop: 6 }} onPress={() => !busy && social('apple')} />}
      <Pressable accessibilityRole="button" accessibilityLabel="Continue with Google" disabled={busy} onPress={() => social('google')} style={({ pressed }) => ({ height: 54, borderRadius: 16, borderWidth: 1, borderColor: '#BCCBC2', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, opacity: pressed ? 0.8 : 1 })}><SvgXml xml={G} width={20} height={20} /><T bold size={17}>Continue with Google</T></Pressable>
      {!mode ? <Btn kind="soft" title="Continue with email" onPress={() => setMode('in')} />
        : <><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 2 }}><View style={{ flex: 1, height: 1, backgroundColor: C.line }} /><T size={14} color={C.mut}>{up ? 'New account' : 'Email'}</T><View style={{ flex: 1, height: 1, backgroundColor: C.line }} /></View>
          {up && <Field label="Your name" value={f.name} onChange={set('name')} auto="name" textContentType="name" />}
          <Field label="Email" value={f.email} onChange={set('email')} keyboard="email-address" autoCapitalize="none" auto="email" textContentType="emailAddress" />
          <Field label="Password" value={f.password} onChange={set('password')} secure autoCapitalize="none" auto={up ? 'new-password' : 'current-password'} textContentType={up ? 'newPassword' : 'password'} hint={up ? 'At least 8 characters.' : undefined} returnKeyType="go" onSubmitEditing={() => ok && run(() => up ? a.signUp(f) : a.signIn(f.email, f.password))} />
          <ErrorLine text={err} />{!!note && <T color={C.green} bold>{note}</T>}
          <Btn title={busy ? 'One moment' : up ? 'Create account' : 'Sign in'} disabled={!ok || busy} onPress={() => run(() => up ? a.signUp(f) : a.signIn(f.email, f.password))} />
          {!up && <Pressable accessibilityRole="button" onPress={forgot} style={{ height: 44, justifyContent: 'center' }}><T bold color={C.green}>Forgot password?</T></Pressable>}
          <Pressable accessibilityRole="button" onPress={() => { setMode(up ? 'in' : 'up'); setErr(''); }} style={{ height: 44, justifyContent: 'center' }}><T bold>{up ? 'Have an account? Sign in' : 'New here? Create an account'}</T></Pressable></>}
      {!mode && <ErrorLine text={err} />}
      <T size={14} color={C.mut} style={{ marginTop: 6 }}>By continuing you agree to PackRocket's <T size={14} bold color={C.green} onPress={() => Linking.openURL(TERMS_URL)}>Terms of Service</T> and <T size={14} bold color={C.green} onPress={() => Linking.openURL(PRIVACY_URL)}>Privacy Policy</T>.</T>
    </ScrollView></KeyboardAvoidingView>;
}
