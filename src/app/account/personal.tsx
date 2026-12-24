import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { call } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { useStore } from '../../lib/store';
import { ErrorLine, Field } from '../../ui/form';
import { Btn, T } from '../../ui/kit';
import { Screen } from '../../ui/settingsKit';
import { C } from '../../ui/theme';

// Your own name. Business details are on their own page.
export default function Personal() {
  const a = useAuth(), s = useStore(), role = a.session?.role === 'mover' ? 'mover' : 'customer';
  const [name, setName] = useState(''), [err, setErr] = useState(''), [done, setDone] = useState(''), [busy, setBusy] = useState(false), [ready, setReady] = useState(false);
  useEffect(() => { call('/api/account/profile', { query: { role } }).then((r) => setName(r.name || a.session?.name || '')).catch((e) => { setErr(e.message); setName(a.session?.name || ''); }).finally(() => setReady(true)); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const save = async () => {
    setErr(''); setDone(''); if (name.trim().length < 2) return setErr('Add your name.');
    setBusy(true);
    try { await call('/api/account/profile', { method: 'PUT', body: { role, name: name.trim() } }); if (role === 'customer') s.edit({ name: name.trim() }); await a.refresh().catch(() => {}); setDone('Saved.'); } catch (e: any) { setErr(e.message); }
    setBusy(false);
  };
  return <Screen title="Personal information">
    {ready && <View style={{ gap: 14 }}>
      <Field label="Your name" value={name} onChange={setName} placeholder="First and last name" />
      <T size={14} color={C.mut}>{role === 'mover' ? 'Your own name, for your account. Customers see your business name.' : 'Movers see your name on your requests.'}</T>
      <ErrorLine text={err} />{!!done && <T bold color={C.green} accessibilityLiveRegion="polite">{done}</T>}
      <Btn title={busy ? 'Saving' : 'Save'} disabled={busy} onPress={save} />
    </View>}
  </Screen>;
}
