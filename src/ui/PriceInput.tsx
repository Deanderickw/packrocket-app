import { TextInput, View } from 'react-native';
import { Round, T, tap } from './kit';
import { C } from './theme';

// Whole dollars only. Typing keeps digits, drops a leading zero, and caps the amount.
export const dollars = (v: string, max: number) => { const n = v.replace(/\D/g, '').replace(/^0+/, '').slice(0, String(max).length); return n && Number(n) > max ? String(max) : n; };
export const usd = (n: number) => '$' + n.toLocaleString('en-US');

// Hourly rate: minus and plus in $5 steps, and the amount can be typed too.
export function HourlyInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const n = Number(value) || 0, step = (d: number) => { tap(); onChange(String(Math.min(999, Math.max(5, (n || 100) + d)))); };
  return <View style={{ borderWidth: 1, borderColor: C.border, borderRadius: 16, padding: 14, gap: 6 }}>
    <T size={15} bold>Hourly rate</T>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <Round icon="minus" label="Lower rate by 5 dollars" onPress={() => step(-5)} />
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <T size={34} bold>$</T>
        <TextInput accessibilityLabel="Hourly rate in dollars" value={value} onChangeText={(v) => onChange(dollars(v, 999))} keyboardType="number-pad" placeholder="100" placeholderTextColor={C.faint} maxLength={3}
          style={{ fontSize: 34, fontWeight: '700', color: C.ink, minWidth: 70, textAlign: 'center', paddingVertical: 4 }} />
      </View>
      <Round icon="plus" label="Raise rate by 5 dollars" onPress={() => step(5)} />
    </View>
    <T size={14} color={C.mut} style={{ textAlign: 'center' }}>per hour</T>
  </View>;
}

// Starting price: one amount, the least a move costs. Shown with a "starts at" line so it can't be
// mistaken for an hourly rate.
export function StartInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return <View style={{ borderWidth: 1, borderColor: C.border, borderRadius: 16, padding: 14, gap: 6 }}>
    <T size={15} bold>Moves start at</T>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, borderBottomWidth: 2, borderColor: C.ink, alignSelf: 'flex-start', paddingRight: 8 }}>
      <T size={28} bold>$</T>
      <TextInput accessibilityLabel="Starting price in dollars" value={value} onChangeText={(v) => onChange(dollars(v, 99999))} keyboardType="number-pad" placeholder="400" placeholderTextColor={C.faint} maxLength={5}
        style={{ fontSize: 28, fontWeight: '700', color: C.ink, minWidth: 90, paddingVertical: 4 }} />
    </View>
    <T size={14} color={C.mut}>The least any move costs with you. The final price depends on the job.</T>
  </View>;
}
