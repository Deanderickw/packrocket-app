import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { more, type Prefs } from '../../lib/live';
import { ErrorLine } from '../../ui/form';
import { T } from '../../ui/kit';
import { Screen, Toggle } from '../../ui/settingsKit';
import { C } from '../../ui/theme';

const Line = ({ title, sub, value, onChange }: { title: string; sub: string; value: boolean; onChange: (v: boolean) => void }) =>
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, borderBottomWidth: 1, borderColor: C.line, paddingVertical: 12 }}><View style={{ flex: 1 }}><T bold>{title}</T><T size={14} color={C.mut}>{sub}</T></View><Toggle label={title} value={value} onChange={onChange} /></View>;

export default function Messaging() {
  const [p, setP] = useState<Prefs | null>(null), [err, setErr] = useState('');
  useEffect(() => { more.prefs().then((r) => setP(r.prefs)).catch((e) => setErr(e.message)); }, []);
  const set = async (patch: Partial<Prefs>) => {
    if (!p) return; const before = p, next = { ...p, ...patch }; setP(next); setErr('');
    try { setP(await more.savePrefs(next)); } catch (e: any) { setP(before); setErr(e.message); }
  };
  return <Screen title="Messaging">
    <ErrorLine text={err} />
    {p && <View>
      <Line title="Show message previews" sub="Notifications show the first words of a message. Off, they just say you have a new message." value={p.previews} onChange={(previews) => set({ previews })} />
      <Line title="Send read receipts" sub="Lets the other person see when you've read their messages. Off, they see Delivered instead." value={p.readReceipts} onChange={(readReceipts) => set({ readReceipts })} />
    </View>}
  </Screen>;
}
