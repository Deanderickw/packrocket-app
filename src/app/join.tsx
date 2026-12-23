import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useAuth } from '../lib/auth';
import { ErrorLine, Field } from '../ui/form';
import { back, Btn, H, Icon, Round, T, Truck } from '../ui/kit';
import { paint } from '../lib/movers';
import type { IconName } from '../ui/icons';
import { C } from '../ui/theme';

const STEPS: [IconName, string, string][] = [
  ['user', 'Three quick details', 'Business name, phone and the ZIP you work from.'],
  ['truck', 'Set up your truck and photos', 'From your dashboard, whenever you are ready.'],
  ['shield', 'We look it over', 'Usually within a day. Then customers near you can find you.'],
];
// Turns on the mover side of the account someone is signed in with. Free, no subscription.
export default function Join() {
  const a = useAuth(), [f, setF] = useState({ business: '', phone: '', zip: '' }), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  if (a.session && a.account?.mover) return <Redirect href="/pro" />;
  const go = async () => { setBusy(true); setErr(''); try { await a.becomeMover(f); router.dismissAll(); router.replace('/pro'); } catch (e: any) { setErr(e.message); } setBusy(false); };
  const preview = paint('join', f.business.trim() || 'Your Business', '#00853E');
  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: '#fff' }}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingTop: 22, gap: 14, paddingBottom: 40 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}><Round icon="close" label="Close" onPress={back} /></View>
      <H size={32}>Get moving jobs on PackRocket</H>
      <T color={C.mut} style={{ marginTop: -6 }}>Free to join. No subscription. Customers near you send requests, and you answer with your price.</T>
      <View style={{ alignItems: 'center', backgroundColor: C.mint, borderRadius: 22, paddingVertical: 10 }}><Truck m={preview} w={280} /></View>
      {!a.session ? <>
        <View style={{ gap: 14, marginVertical: 4 }}>{STEPS.map(([i, t, s]) => <View key={t} style={{ flexDirection: 'row', gap: 12 }}><View style={{ width: 40, height: 40, borderRadius: 40, backgroundColor: C.fill, alignItems: 'center', justifyContent: 'center' }}><Icon name={i} size={20} /></View><View style={{ flex: 1 }}><T bold>{t}</T><T size={15} color={C.mut}>{s}</T></View></View>)}</View>
        <Btn title="Continue" onPress={() => router.push({ pathname: '/auth', params: { then: 'mover' } })} />
        <T size={14} color={C.mut} style={{ textAlign: 'center' }}>Already plan moves on PackRocket? Use that same account.</T>
      </> : <>
        <T size={15} color={C.mut}>Signed in as {a.session.email}</T>
        <Field label="Business name" value={f.business} onChange={set('business')} auto="organization" />
        <Field label="Business phone" value={f.phone} onChange={set('phone')} keyboard="phone-pad" auto="tel" hint="Customers see it only after they book you." />
        <Field label="ZIP code you work from" value={f.zip} onChange={(v) => set('zip')(v.replace(/\D/g, '').slice(0, 5))} keyboard="number-pad" auto="postal-code" />
        <ErrorLine text={err} />
        <Btn title={busy ? 'One moment' : 'Start my mover profile'} disabled={busy || !f.business.trim() || f.phone.replace(/\D/g, '').length < 10 || f.zip.length < 5} onPress={go} />
        <T size={14} color={C.mut} style={{ textAlign: 'center' }}>You can set up your truck, photos and prices next. Customers see you once we've looked it over.</T>
      </>}
    </ScrollView></KeyboardAvoidingView>;
}
