import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, View } from 'react-native';
import { useAuth } from '../lib/auth';
import { useStore } from '../lib/store';
import { PRIVACY_URL, TERMS_URL } from '../lib/links';
import { back, Btn, H, T, Top } from '../ui/kit';
import { ErrorLine, Field } from '../ui/form';
import { C } from '../ui/theme';

export default function Auth() {
  const p = useLocalSearchParams<{ role?: string; why?: string }>(), role = p.role === 'mover' ? 'mover' : 'customer', a = useAuth(), { setDemo } = useStore();
  const [mode, setMode] = useState<'in' | 'up'>(role === 'mover' ? 'in' : 'up'), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [note, setNote] = useState('');
  const [f, setF] = useState({ name: '', business: '', phone: '', zip: '', email: '', password: '' }), set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  const up = mode === 'up';
  const ok = f.email.includes('@') && f.password.length >= (up ? 8 : 1) && (!up || (f.name.trim() && (role === 'customer' || (f.business.trim() && f.phone && f.zip.length >= 5))));
  const go = async () => {
    setBusy(true); setErr('');
    try {
      if (up) await a.signUp(role, f); else await a.signIn(role, f.email, f.password);
      a.setWelcomed();
      if (role === 'mover') router.replace('/pro'); else { setDemo(false); if (router.canGoBack()) router.back(); else router.replace('/'); }
    } catch (e: any) { setErr(e.message); }
    setBusy(false);
  };
  const forgot = async () => { if (!f.email.includes('@')) return setErr('Enter your email first.'); try { await a.resetPassword(f.email); setNote('Check your email for a link to reset your password.'); setErr(''); } catch (e: any) { setErr(e.message); } };
  const title = role === 'mover' ? (up ? 'Join as a mover' : 'Mover sign in') : p.why === 'ask' ? 'Create an account to ask movers' : up ? 'Create your account' : 'Welcome back';
  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: '#fff' }}><Top />
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 40 }}>
      <H size={32}>{title}</H>
      {role === 'mover' && up && <T color={C.mut}>Free to join. Customers near you send requests, and you answer with your price.</T>}
      {up && <Field label="Your name" value={f.name} onChange={set('name')} auto="name" textContentType="name" />}
      {up && role === 'mover' && <><Field label="Business name" value={f.business} onChange={set('business')} auto="organization" /><Field label="Business phone" value={f.phone} onChange={set('phone')} keyboard="phone-pad" auto="tel" hint="Customers see it only after they book you." /><Field label="ZIP code you work from" value={f.zip} onChange={set('zip')} keyboard="number-pad" auto="postal-code" /></>}
      <Field label="Email" value={f.email} onChange={set('email')} keyboard="email-address" autoCapitalize="none" auto="email" textContentType="emailAddress" />
      <Field label="Password" value={f.password} onChange={set('password')} secure autoCapitalize="none" auto={up ? 'new-password' : 'current-password'} textContentType={up ? 'newPassword' : 'password'} hint={up ? 'At least 8 characters.' : undefined} returnKeyType="go" onSubmitEditing={() => ok && go()} />
      <ErrorLine text={err} />{!!note && <T color={C.green} bold>{note}</T>}
      <Btn title={busy ? 'One moment' : up ? 'Create account' : 'Sign in'} disabled={!ok || busy} onPress={go} />
      {!up && <Pressable accessibilityRole="button" onPress={forgot} style={{ height: 44, justifyContent: 'center' }}><T bold color={C.green}>Forgot password?</T></Pressable>}
      <Pressable accessibilityRole="button" onPress={() => { setMode(up ? 'in' : 'up'); setErr(''); }} style={{ height: 44, justifyContent: 'center' }}><T bold>{up ? 'Have an account? Sign in' : 'New here? Create an account'}</T></Pressable>
      {up && <T size={14} color={C.mut}>By creating an account you agree to PackRocket's <T size={14} bold color={C.green} onPress={() => Linking.openURL(TERMS_URL)}>Terms of Service</T> and <T size={14} bold color={C.green} onPress={() => Linking.openURL(PRIVACY_URL)}>Privacy Policy</T>.</T>}
      <View style={{ height: 8 }} />
      <Pressable accessibilityRole="button" onPress={() => { back(); router.push({ pathname: '/auth', params: { role: role === 'mover' ? 'customer' : 'mover' } }); }} style={{ height: 44, justifyContent: 'center' }}><T color={C.mut}>{role === 'mover' ? 'Moving, not a mover? Use a customer account' : 'Are you a mover? Sign in here'}</T></Pressable>
    </ScrollView></KeyboardAvoidingView>;
}
