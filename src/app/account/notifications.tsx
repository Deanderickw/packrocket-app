import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { getSession } from '../../lib/api';
import { more, type PrefKind, type Prefs } from '../../lib/live';
import { enablePush } from '../../lib/push';
import { ErrorLine } from '../../ui/form';
import { T } from '../../ui/kit';
import { Group, Screen, Toggle } from '../../ui/settingsKit';
import { C } from '../../ui/theme';

// Only the kinds this side of PackRocket actually sends.
const KINDS: Record<'customer' | 'mover', { k: PrefKind; title: string; sub: string }[]> = {
  customer: [
    { k: 'messages', title: 'New messages', sub: 'From your mover' },
    { k: 'offers', title: 'Pricing offers', sub: 'A mover sends a price, or can\'t take the move' },
    { k: 'bookings', title: 'Connections and hires', sub: 'You connect with a mover or hire one' },
    { k: 'reminders', title: 'Move reminders', sub: 'The day before, and asking for a review after' },
    { k: 'promos', title: 'News and offers from PackRocket', sub: 'Off unless you turn it on' },
  ],
  mover: [
    { k: 'requests', title: 'Moving requests', sub: 'A customer sends you a request' },
    { k: 'messages', title: 'New messages', sub: 'From your customers' },
    { k: 'bookings', title: 'Connections and hires', sub: 'A customer connects with you or hires you' },
    { k: 'cancellations', title: 'Cancellations', sub: 'A customer cancels' },
    { k: 'reminders', title: 'Move reminders', sub: 'The day before a move you were hired for' },
    { k: 'approval', title: 'Approval and verification', sub: 'Your profile goes live or gets verified' },
    { k: 'promos', title: 'News and offers from PackRocket', sub: 'Off unless you turn it on' },
  ],
};

// Push and email, set separately for each kind. Saved to the account, so they follow you to a new phone.
export default function Notifications() {
  const role = getSession()?.role === 'mover' ? 'mover' : 'customer';
  const [p, setP] = useState<Prefs | null>(null), [required, setRequired] = useState<PrefKind[]>([]), [err, setErr] = useState('');
  useEffect(() => { more.prefs().then((r) => { setP(r.prefs); setRequired(r.required.email); }).catch((e) => setErr(e.message)); }, []);
  const set = async (ch: 'push' | 'email', k: PrefKind, v: boolean) => {
    if (!p) return;
    const before = p, next = { ...p, [ch]: { ...p[ch], [k]: v } };
    setP(next); setErr('');
    if (ch === 'push' && v) enablePush(true).catch(() => {}); // turning one on asks the phone for permission if needed
    try { setP(await more.savePrefs(next)); } catch (e: any) { setP(before); setErr(e.message); }
  };
  return <Screen title="Notifications">
    <ErrorLine text={err} />
    {p && KINDS[role].map(({ k, title, sub }) => <View key={k} style={{ gap: 2, borderBottomWidth: 1, borderColor: C.line, paddingBottom: 12 }}>
      <T bold>{title}</T><T size={14} color={C.mut}>{sub}</T>
      <View style={{ flexDirection: 'row', gap: 22, marginTop: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Toggle label={`${title}: push`} value={p.push[k]} onChange={(v) => set('push', k, v)} /><T size={15}>Push</T></View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Toggle label={`${title}: email`} value={p.email[k]} locked={required.includes(k)} onChange={(v) => set('email', k, v)} /><T size={15}>{required.includes(k) ? 'Email, always on' : 'Email'}</T></View>
      </View>
    </View>)}
    {p && <Group note="Password resets, payment receipts, connection and hire emails and approval emails always go out, because they're records of your account. PackRocket doesn't send news and offers yet; when it does, only people who turn it on get them." ><View /></Group>}
  </Screen>;
}
