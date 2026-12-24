import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { call } from '../lib/api';
import { passwordOk } from '../lib/password';
import { ErrorLine, Field } from '../ui/form';
import { back, Btn, H, Round, T, useTopGap } from '../ui/kit';
import { PasswordRules } from '../ui/PasswordRules';
import { C } from '../ui/theme';

// Forgot password: we email a 6-digit code, they type it here with a new password.
// A code works in any email app (links that open apps are often blocked) and needs no website.
export default function ResetPassword() {
  const topGap = useTopGap(20);
  const p = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(p.email ?? ''), [step, setStep] = useState<'email' | 'code' | 'done'>('email');
  const [code, setCode] = useState(''), [pw, setPw] = useState(''), [pw2, setPw2] = useState('');
  const [busy, setBusy] = useState(false), [err, setErr] = useState(''), [note, setNote] = useState('');
  const run = async (f: () => Promise<void>) => { setBusy(true); setErr(''); try { await f(); } catch (e: any) { setErr(e.message); } setBusy(false); };
  const send = () => run(async () => { const r = await call<{ message: string }>('/api/app/forgot-password', { body: { email: email.trim() } }); setNote(r.message); setStep('code'); });
  const save = () => run(async () => { await call('/api/app/reset-password', { body: { email: email.trim(), code, newPassword: pw } }); setStep('done'); });
  const mismatch = !!pw2 && pw !== pw2;

  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: '#fff' }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, paddingTop: topGap, paddingBottom: 6 }}><H size={26}>Reset password</H><Round icon="close" label="Close" onPress={back} /></View>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40, gap: 14 }}>
      {step === 'email' && <>
        <T color={C.mut}>Enter the email you signed up with. We'll send you a 6-digit code.</T>
        <Field label="Email" value={email} onChange={setEmail} keyboard="email-address" autoCapitalize="none" auto="email" textContentType="emailAddress" />
        <ErrorLine text={err} />
        <Btn title={busy ? 'Sending' : 'Send code'} disabled={busy || !email.includes('@')} onPress={send} />
      </>}
      {step === 'code' && <>
        <T color={C.mut}>{note} Check {email.trim()} and type the code below.</T>
        <Field label="Code from the email" value={code} onChange={(v) => setCode(v.replace(/\D/g, '').slice(0, 10))} keyboard="number-pad" auto="one-time-code" textContentType="oneTimeCode" />
        <Field label="New password" value={pw} onChange={setPw} secure autoCapitalize="none" auto="new-password" textContentType="newPassword" />
        <PasswordRules value={pw} />
        <Field label="Type it again" value={pw2} onChange={setPw2} secure autoCapitalize="none" auto="new-password" textContentType="newPassword" error={mismatch ? "These don't match yet." : undefined} />
        <ErrorLine text={err} />
        <Btn title={busy ? 'Saving' : 'Save new password'} disabled={busy || code.length < 6 || !passwordOk(pw) || pw !== pw2} onPress={save} />
        <Btn kind="outline" title="Send a new code" disabled={busy} onPress={send} />
        <T size={14} color={C.mut}>If you joined with Apple or Google, you don't have a PackRocket password. We'll email you how to sign in instead.</T>
      </>}
      {step === 'done' && <>
        <T>Your password is changed. Sign in with your new password.</T>
        <Btn title="Back to sign in" onPress={back} />
      </>}
    </ScrollView>
  </KeyboardAvoidingView>;
}
