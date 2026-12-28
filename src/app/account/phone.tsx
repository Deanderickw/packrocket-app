import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { call } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { formatPhone, phoneOk, showPhone, toE164 } from '../../lib/phone';
import { useStore } from '../../lib/store';
import { ErrorLine, Field } from '../../ui/form';
import { Btn, T } from '../../ui/kit';
import { Screen } from '../../ui/settingsKit';
import { C } from '../../ui/theme';

export default function Phone() {
  const a = useAuth(), s = useStore(), role = a.session?.role === 'mover' ? 'mover' : 'customer';
  const [phone, setPhone] = useState(''), [err, setErr] = useState(''), [done, setDone] = useState(''), [busy, setBusy] = useState(false), [ready, setReady] = useState(false);
  useEffect(() => { call('/api/account/profile', { query: { role } }).then((r) => setPhone(r.phone ? showPhone(r.phone) : '')).catch((e) => setErr(e.message)).finally(() => setReady(true)); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const save = async () => {
    setErr(''); setDone(''); if (phone && !phoneOk(phone)) return setErr('Add a 10-digit phone number.');
    setBusy(true);
    try { await call('/api/account/profile', { method: 'PUT', body: { role, phone: phone ? toE164(phone) : '' } }); if (role === 'customer') s.edit({ phone }); setDone('Saved.'); } catch (e: any) { setErr(e.message); }
    setBusy(false);
  };
  return <Screen title="Phone number">
    {ready && <View style={{ gap: 14 }}>
      <Field label="Phone" value={phone} onChange={(v) => setPhone(formatPhone(v, phone))} phone />
      <T size={14} color={C.mut}>{role === 'mover' ? 'Customers see this number after they connect with you.' : 'Movers see your number only after you connect with them. It fills in your next request.'}</T>
      <ErrorLine text={err} />{!!done && <T bold color={C.green} accessibilityLiveRegion="polite">{done}</T>}
      <Btn title={busy ? 'Saving' : 'Save'} disabled={busy} onPress={save} />
    </View>}
  </Screen>;
}
