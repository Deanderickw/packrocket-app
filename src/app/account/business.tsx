import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { call } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { ErrorLine, Field } from '../../ui/form';
import { Btn, T } from '../../ui/kit';
import { Group, Row, Screen } from '../../ui/settingsKit';
import { C } from '../../ui/theme';

// Movers only: the business name customers see. The truck, photos, pricing and insurance are on My profile.
export default function Business() {
  const a = useAuth(), [name, setName] = useState(''), [err, setErr] = useState(''), [done, setDone] = useState(''), [busy, setBusy] = useState(false), [ready, setReady] = useState(false);
  useEffect(() => { call('/api/account/profile', { query: { role: 'mover' } }).then((r) => setName(r.business || '')).catch((e) => setErr(e.message)).finally(() => setReady(true)); }, []);
  if (a.session?.role !== 'mover') return <Screen title="Business information"><T color={C.mut}>This page is for mover accounts.</T></Screen>;
  const save = async () => {
    setErr(''); setDone(''); if (name.trim().length < 2) return setErr('Add your business name.');
    setBusy(true);
    try { await call('/api/account/profile', { method: 'PUT', body: { role: 'mover', business: name.trim() } }); await a.refresh().catch(() => {}); setDone('Saved. Your truck lettering stays as it is; change it on My profile.'); } catch (e: any) { setErr(e.message); }
    setBusy(false);
  };
  return <Screen title="Business information">
    {ready && <View style={{ gap: 14 }}>
      <Field label="Business name" value={name} onChange={setName} placeholder="Your moving company" />
      <ErrorLine text={err} />{!!done && <T bold color={C.green} accessibilityLiveRegion="polite">{done}</T>}
      <Btn title={busy ? 'Saving' : 'Save'} disabled={busy} onPress={save} />
    </View>}
    <Group title="Public profile"><Row icon="truck" title="Truck, photos, pricing and insurance" sub="On your My profile tab" onPress={() => { if (router.canDismiss()) router.dismissAll(); router.navigate('/pro/listing'); }} /></Group>
  </Screen>;
}
