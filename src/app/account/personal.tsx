import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, View } from 'react-native';
import { call } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { SUPPORT_EMAIL } from '../../lib/links';
import { formatPhone, toE164, showPhone, phoneOk } from '../../lib/phone';
import { useStore } from '../../lib/store';
import { ErrorLine, Field } from '../../ui/form';
import { Btn, T } from '../../ui/kit';
import { Group, Row, Screen } from '../../ui/settingsKit';
import { C } from '../../ui/theme';

// Name and phone for this account. Email changes go through support, so nobody can take over an
// account by changing its email from a phone left unlocked.
export default function Personal() {
  const a = useAuth(), s = useStore(), mover = a.session?.role === 'mover';
  const [name, setName] = useState(''), [phone, setPhone] = useState(''), [extra, setExtra] = useState(''), [err, setErr] = useState(''), [done, setDone] = useState(''), [busy, setBusy] = useState(false), [ready, setReady] = useState(false);
  useEffect(() => {
    call('/api/account/profile', { query: { role: mover ? 'mover' : 'customer' } })
      .then((r) => { setName(r.name || a.session?.name || ''); setPhone(r.phone ? showPhone(r.phone) : ''); setExtra(mover ? r.business || '' : ''); setReady(true); })
      .catch((e) => { setErr(e.message); setName(a.session?.name || ''); setReady(true); });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const save = async () => {
    setErr(''); setDone('');
    if (name.trim().length < 2) return setErr('Add your name.');
    if (phone && !phoneOk(phone)) return setErr('Add a 10-digit phone number.');
    setBusy(true);
    try {
      await call('/api/account/profile', { method: 'PUT', body: { role: mover ? 'mover' : 'customer', name: name.trim(), phone: phone ? toE164(phone) : '' } });
      if (!mover) s.edit({ name: name.trim(), phone }); // so the next request is filled in
      await a.refresh().catch(() => {});
      setDone('Saved.');
    } catch (e: any) { setErr(e.message); }
    setBusy(false);
  };
  return <Screen title={mover ? 'Account and business' : 'Personal information'}>
    {ready && <View style={{ gap: 14 }}>
      <Field label="Your name" value={name} onChange={setName} placeholder="First and last name" />
      <Field label="Phone" value={phone} onChange={(v) => setPhone(formatPhone(v, phone))} phone />
      <T size={14} color={C.mut}>{mover ? 'Customers see your business phone after they book you.' : 'Movers see your number only after you book them.'}</T>
      <ErrorLine text={err} />{!!done && <T bold color={C.green} accessibilityLiveRegion="polite">{done}</T>}
      <Btn title={busy ? 'Saving' : 'Save changes'} disabled={busy} onPress={save} />
    </View>}
    {mover && <Group title="Business"><Row title={extra || 'Business name'} sub="Name, truck, pricing and photos are in Edit public profile" onPress={() => router.push('/business/edit' as never)} /></Group>}
    <Group title="Email" note="To change the email you sign in with, email support from your current address and we'll move your account over.">
      <Row title={a.session?.email ?? ''} sub="Used to sign in and for receipts" />
      <Row icon="mail" title="Ask to change my email" onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Change my PackRocket email')}`)} />
    </Group>
  </Screen>;
}
