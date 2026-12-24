import { useState } from 'react';
import { Pressable, TextInput, View, type KeyboardTypeOptions, type TextInputProps } from 'react-native';
import { formatPhone } from '../lib/phone';
import { Icon, T, tap } from './kit';
import { C } from './theme';

export function Field({ label, value, onChange, placeholder, lines, keyboard, secure, auto, hint, phone, error, ...rest }: { label: string; value: string; onChange: (s: string) => void; placeholder?: string; lines?: number; keyboard?: KeyboardTypeOptions; secure?: boolean; auto?: TextInputProps['autoComplete']; hint?: string; phone?: boolean; error?: string } & Pick<TextInputProps, 'autoCapitalize' | 'textContentType' | 'returnKeyType' | 'onSubmitEditing'>) {
  // Passwords start hidden; the eye shows them. Phone numbers format as they're typed: (251) 123-4567.
  const [shown, setShown] = useState(false), hidden = !!secure && !shown;
  const change = phone ? (v: string) => onChange(formatPhone(v, value)) : onChange;
  return <View style={{ gap: 5 }}>
    <T size={15} bold>{label}</T>
    <View><TextInput accessibilityLabel={label} value={value} onChangeText={change} placeholder={placeholder ?? (phone ? '(251) 123-4567' : undefined)} placeholderTextColor="#6F7F76" multiline={!!lines} keyboardType={phone ? 'phone-pad' : keyboard} secureTextEntry={hidden} autoComplete={phone ? 'tel' : auto} {...(phone ? { textContentType: 'telephoneNumber' as const, maxLength: 14 } : {})} autoCorrect={!secure && !phone && keyboard !== 'email-address'} {...rest}
      style={{ fontSize: 16, color: C.ink, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, paddingRight: secure ? 52 : 14, paddingVertical: 12, minHeight: lines ? lines * 24 + 24 : 50, textAlignVertical: 'top', borderColor: error ? '#B3261E' : '#BCCBC2' }} />
      {secure && <Pressable accessibilityRole="button" accessibilityLabel={shown ? 'Hide password' : 'Show password'} onPress={() => setShown(!shown)} hitSlop={6} style={{ position: 'absolute', right: 4, top: 3, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon name={shown ? 'eye-off' : 'eye'} size={21} color={C.mut} /></Pressable>}</View>
    {!!error ? <T size={14} color="#B3261E">{error}</T> : !!hint && <T size={14} color={C.mut}>{hint}</T>}
  </View>;
}
export function Choice({ title, sub, on, onPress }: { title: string; sub?: string; on: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => { tap(); onPress(); }} style={{ flexDirection: 'row', gap: 14, alignItems: 'center', padding: 14, borderRadius: 16, borderWidth: on ? 2 : 1, borderColor: on ? C.green : '#CBD7D0', backgroundColor: '#fff' }}>
    <View style={{ width: 24, height: 24, borderRadius: 24, borderWidth: on ? 7 : 2, borderColor: on ? C.green : '#9DB0A4' }} />
    <View style={{ flex: 1 }}><T bold>{title}</T>{!!sub && <T size={14} color={C.mut}>{sub}</T>}</View>
  </Pressable>;
}
const CHIP: Record<string, [string, string, string]> = {
  // [label, dot color, text color]
  sent: ['Waiting for reply', '#D99A2B', C.ink], offered: ['Offer in', C.green, C.ink], booked: ['Booked', C.green, C.green],
  declined: ['Not available', '#B5BDB8', C.mut], cancelled: ['Canceled', '#B5BDB8', C.mut], completed: ['Done', '#B5BDB8', C.mut],
};
export const StatusChip = ({ status, mover }: { status: string; mover?: boolean }) => {
  const [label, bg, fg] = CHIP[status] ?? CHIP.sent, text = mover ? ({ sent: 'New', offered: 'Offer sent' } as Record<string, string>)[status] ?? label : label;
  return <View style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 8, height: 8, borderRadius: 8, backgroundColor: bg }} /><T size={13} bold color={fg}>{text}</T></View>;
};
export const ErrorLine = ({ text }: { text: string }) => text ? <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', gap: 8, backgroundColor: '#FBE6E2', borderRadius: 12, padding: 12 }}><Icon name="close" size={18} color="#9A2A16" /><T size={15} color="#7A2112" style={{ flex: 1 }}>{text}</T></View> : null;
export const niceDate = (iso: string) => { if (!iso) return ''; const [y, m, d] = iso.slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }); };
export const shortPlace = (a: string | null) => (a ?? '').split(',')[0];

// Reviews: a row of stars to pick from, and one review as it reads on a profile.
export type Review = { id: string; rating: number; comment: string; customerName: string; createdAt: string; moveDate?: string | null; verified: boolean; moverReply: string };
export function StarPicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return <View accessibilityRole="adjustable" accessibilityLabel={`${value || 'No'} stars`} style={{ flexDirection: 'row', gap: 6 }}>{[1, 2, 3, 4, 5].map((n) => <Pressable key={n} accessibilityRole="button" accessibilityLabel={`${n} star${n > 1 ? 's' : ''}`} hitSlop={4} onPress={() => { tap(); onChange(n); }} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}><Icon name="star" size={38} color={n <= value ? '#F2B632' : '#D5DED8'} /></Pressable>)}</View>;
}
export const StarRow = ({ n, size = 16 }: { n: number; size?: number }) => <View accessible accessibilityLabel={`${n} out of 5 stars`} style={{ flexDirection: 'row', gap: 2 }}>{[1, 2, 3, 4, 5].map((i) => <Icon key={i} name="star" size={size} color={i <= n ? '#F2B632' : '#D5DED8'} />)}</View>;
export function ReviewCard({ r, mover }: { r: Review; mover?: string }) {
  const when = (r.moveDate || r.createdAt || '').slice(0, 10);
  return <View style={{ paddingVertical: 14, borderBottomWidth: 1, borderColor: C.line, gap: 6 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><StarRow n={r.rating} /><T bold size={15} style={{ flex: 1 }}>{r.customerName}</T>{r.verified && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Icon name="check" size={13} color={C.green} /><T size={13} color={C.mut}>Booked on PackRocket</T></View>}</View>
    {!!r.comment && <T>{r.comment}</T>}
    {!!when && <T size={13} color={C.mut}>{r.moveDate ? 'Moved ' : ''}{niceDate(when)}</T>}
    {!!r.moverReply && <View style={{ borderLeftWidth: 2, borderColor: C.line, paddingLeft: 12, marginTop: 4 }}><T size={14} bold>{mover ? `${mover} replied` : 'Mover replied'}</T><T size={15}>{r.moverReply}</T></View>}
  </View>;
}
