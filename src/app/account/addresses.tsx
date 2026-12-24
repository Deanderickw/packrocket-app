import { useEffect, useState } from 'react';
import { Alert, Platform, View } from 'react-native';
import { more } from '../../lib/live';
import { useStore } from '../../lib/store';
import { ErrorLine, Field } from '../../ui/form';
import { Btn, T } from '../../ui/kit';
import { Group, Row, Screen } from '../../ui/settingsKit';
import { C } from '../../ui/theme';

type A = { id: string; label: string; address: string };
// Saved addresses. Tapping one fills it into your move as the pickup.
export default function Addresses() {
  const s = useStore(), [list, setList] = useState<A[] | null>(null), [label, setLabel] = useState(''), [address, setAddress] = useState(''), [err, setErr] = useState(''), [note, setNote] = useState('');
  const load = () => more.addresses().then(setList).catch((e) => { setErr(e.message); setList([]); });
  useEffect(() => { load(); }, []);
  const add = async () => {
    setErr(''); if (address.trim().length < 5) return setErr('Type the full address.');
    try { await more.addAddress(label.trim(), address.trim()); setLabel(''); setAddress(''); load(); } catch (e: any) { setErr(e.message); }
  };
  const remove = (a: A) => {
    const run = async () => { try { await more.removeAddress(a.id); load(); } catch (e: any) { setErr(e.message); } };
    if (Platform.OS === 'web') return run();
    Alert.alert('Remove this address?', a.address, [{ text: 'Keep', style: 'cancel' }, { text: 'Remove', style: 'destructive', onPress: run }]);
  };
  const use = (a: A) => {
    const [street, city = '', rest = ''] = a.address.split(',').map((x) => x.trim()), [state = '', zip = ''] = rest.split(/\s+/);
    s.edit({ from: street, fromCity: city, fromState: state.toUpperCase().slice(0, 2), fromZip: zip });
    setNote(`${a.label || 'Address'} is now your pickup address.`);
  };
  return <Screen title="Saved addresses">
    {list && list.length > 0 && <Group note="Tap one to use it as your pickup address. Hold to remove.">
      {list.map((a) => <Row key={a.id} icon="pin" title={a.label || a.address} sub={a.label ? a.address : undefined} onPress={() => use(a)} right={<T bold color={C.red} onPress={() => remove(a)} accessibilityRole="button" accessibilityLabel={`Remove ${a.label || a.address}`}>Remove</T>} />)}
    </Group>}
    {list && list.length === 0 && <T color={C.mut}>No saved addresses yet.</T>}
    {!!note && <T bold color={C.green} accessibilityLiveRegion="polite">{note}</T>}
    <View style={{ gap: 12 }}>
      <Field label="Name it (optional)" value={label} onChange={setLabel} placeholder="Home, Mom's, Storage" />
      <Field label="Address" value={address} onChange={setAddress} placeholder="123 Main St, Robertsdale, AL 36567" />
      <ErrorLine text={err} />
      <Btn kind="outline" title="Save address" onPress={add} />
    </View>
  </Screen>;
}
