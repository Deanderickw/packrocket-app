import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, View } from 'react-native';
import { call } from '../lib/api';
import { offers, SERVICES, type ServiceId } from '../lib/services';
import { ErrorLine } from '../ui/form';
import { back, Btn, Dock, H, Round, T, useTopGap } from '../ui/kit';
import { ServicePicker } from '../ui/ServicePicker';
import { C } from '../ui/theme';

// A mover's services. Customers who pick one of these under "Just need a hand?" find this mover.
// Movers who never picked get a head start from the services they typed on their profile.
export default function EditServices() {
  const topGap = useTopGap(20);
  const [start, setStart] = useState<ServiceId[] | null>(null), [ids, setIds] = useState<ServiceId[]>([]), [loadErr, setLoadErr] = useState('');
  const [busy, setBusy] = useState(false), [err, setErr] = useState(''), [saved, setSaved] = useState(false);
  useEffect(() => {
    call<{ ids: string[] | null; legacy: string }>('/api/mover/services').then((r) => {
      const typed = String(r.legacy || '').split(',').map((x) => x.trim()).filter(Boolean);
      const v = r.ids ? SERVICES.filter((s) => r.ids!.includes(s.id)).map((s) => s.id) : SERVICES.filter((s) => offers({ services: typed, serviceIds: null }, s.id)).map((s) => s.id);
      setStart(r.ids ? v : []); setIds(v);
    }).catch((e) => setLoadErr(e.message));
  }, []);
  const dirty = !!start && JSON.stringify([...ids].sort()) !== JSON.stringify([...start].sort());
  const save = async () => {
    setBusy(true); setErr('');
    try { await call('/api/mover/services', { method: 'PUT', body: { ids } }); setStart(ids); setSaved(true); } catch (e: any) { setErr(e.message); }
    setBusy(false);
  };
  const close = () => dirty ? Alert.alert('Leave without saving?', 'Your service changes will be lost.', [{ text: 'Keep editing', style: 'cancel' }, { text: 'Leave', style: 'destructive', onPress: back }]) : back();
  return <View style={{ flex: 1, backgroundColor: '#fff' }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, paddingTop: topGap, paddingBottom: 6 }}><H size={26}>Services offered</H><Round icon="close" label="Close" onPress={close} /></View>
    {!start ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30 }}>{loadErr ? <T color={C.mut} style={{ textAlign: 'center' }}>{loadErr}</T> : <ActivityIndicator color={C.green} />}</View> : <>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 30, gap: 12 }}>
        <T color={C.mut}>Pick everything you do. Customers looking for these services will find you.</T>
        <ServicePicker value={ids} onChange={(v) => { setIds(v); setSaved(false); }} />
      </ScrollView>
      <Dock><ErrorLine text={err} /><Btn title={busy ? 'Saving' : saved && !dirty ? 'Saved' : 'Save services'} disabled={busy || !dirty || !ids.length} onPress={save} />
        {!ids.length && <T size={14} color={C.mut} style={{ textAlign: 'center', marginTop: 8 }}>Pick at least one service.</T>}</Dock>
    </>}
  </View>;
}
