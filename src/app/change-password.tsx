import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { call } from '../lib/api';
import { passwordOk } from '../lib/password';
import { ErrorLine, Field } from '../ui/form';
import { back, Btn, H, Round, T, useTopGap } from '../ui/kit';
import { PasswordRules } from '../ui/PasswordRules';
import { C } from '../ui/theme';

// Change password, for customers and movers. They confirm their current password first.
// Accounts that use Sign in with Apple or Google don't have a password, so they're told that.
export default function ChangePassword() {
  const topGap = useTopGap(20);
  const [info, setInfo] = useState<{ hasPassword: boolean; providers: string[] } | null>(null), [loadErr, setLoadErr] = useState('');
  const [cur, setCur] = useState(''), [pw, setPw] = useState(''), [pw2, setPw2] = useState('');
  const [busy, setBusy] = useState(false), [err, setErr] = useState(''), [done, setDone] = useState(false);
  useEffect(() => { call<{ hasPassword: boolean; providers: string[] }>('/api/account/security').then(setInfo).catch((e) => setLoadErr(e.message)); }, []);
  const save = async () => { setBusy(true); setErr(''); try { await call('/api/account/password', { body: { currentPassword: cur, newPassword: pw } }); setDone(true); } catch (e: any) { setErr(e.message); } setBusy(false); };
  const via = info?.providers.includes('apple') ? 'Apple' : 'Google';
  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: '#fff' }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, paddingTop: topGap, paddingBottom: 6 }}><H size={26}>Change password</H><Round icon="close" label="Close" onPress={back} /></View>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40, gap: 14 }}>
      {!info ? (loadErr ? <ErrorLine text={loadErr} /> : <ActivityIndicator color={C.green} style={{ marginTop: 30 }} />)
        : !info.hasPassword ? <><T>You sign in with {via}, so your account doesn't have a PackRocket password to change.</T><T color={C.mut}>To change how you sign in to {via}, use your {via} account settings.</T><Btn kind="outline" title="Done" onPress={back} /></>
        : done ? <><T>Your password is changed.</T><Btn title="Done" onPress={back} /></>
        : <>
          <Field label="Current password" value={cur} onChange={setCur} secure autoCapitalize="none" auto="current-password" textContentType="password" />
          <Field label="New password" value={pw} onChange={setPw} secure autoCapitalize="none" auto="new-password" textContentType="newPassword" />
          <PasswordRules value={pw} />
          <Field label="Type the new one again" value={pw2} onChange={setPw2} secure autoCapitalize="none" auto="new-password" textContentType="newPassword" error={pw2 && pw !== pw2 ? "These don't match yet." : undefined} />
          <ErrorLine text={err} />
          <Btn title={busy ? 'Saving' : 'Change password'} disabled={busy || !cur || !passwordOk(pw) || pw !== pw2} onPress={save} />
        </>}
    </ScrollView>
  </KeyboardAvoidingView>;
}
