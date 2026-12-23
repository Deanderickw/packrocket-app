import { Pressable, TextInput, View, type KeyboardTypeOptions, type TextInputProps } from 'react-native';
import { Icon, T, tap } from './kit';
import { C } from './theme';

export function Field({ label, value, onChange, placeholder, lines, keyboard, secure, auto, hint, ...rest }: { label: string; value: string; onChange: (s: string) => void; placeholder?: string; lines?: number; keyboard?: KeyboardTypeOptions; secure?: boolean; auto?: TextInputProps['autoComplete']; hint?: string } & Pick<TextInputProps, 'autoCapitalize' | 'textContentType' | 'returnKeyType' | 'onSubmitEditing'>) {
  return <View style={{ gap: 5 }}>
    <T size={15} bold>{label}</T>
    <TextInput accessibilityLabel={label} value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={C.faint} multiline={!!lines} keyboardType={keyboard} secureTextEntry={secure} autoComplete={auto} autoCorrect={!secure && keyboard !== 'email-address'} {...rest}
      style={{ fontSize: 16, color: C.ink, borderWidth: 1, borderColor: C.border, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, minHeight: lines ? lines * 24 + 24 : 50, textAlignVertical: 'top' }} />
    {!!hint && <T size={14} color={C.mut}>{hint}</T>}
  </View>;
}
export function Choice({ title, sub, on, onPress }: { title: string; sub?: string; on: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => { tap(); onPress(); }} style={{ flexDirection: 'row', gap: 14, alignItems: 'center', padding: 14, borderRadius: 12, borderWidth: on ? 2 : 1, borderColor: on ? C.green : C.border, backgroundColor: C.bg }}>
    <View style={{ width: 24, height: 24, borderRadius: 14, borderWidth: on ? 7 : 2, borderColor: on ? C.green : C.faint }} />
    <View style={{ flex: 1 }}><T bold>{title}</T>{!!sub && <T size={14} color={C.mut}>{sub}</T>}</View>
  </Pressable>;
}
const CHIP: Record<string, [string, string, string]> = {
  // Status chips: neutral while waiting, dark when there's something to act on, green once booked.
  sent: ['Waiting for reply', C.fill, C.ink2], offered: ['Offer in', C.ink, '#fff'], booked: ['Booked', C.green, '#fff'],
  declined: ['Not available', C.fill, C.mut], cancelled: ['Canceled', C.fill, C.mut], completed: ['Done', C.fill, C.mut],
};
export const StatusChip = ({ status, mover }: { status: string; mover?: boolean }) => {
  const [label, bg, fg] = CHIP[status] ?? CHIP.sent, text = mover ? ({ sent: 'New', offered: 'Offer sent' } as Record<string, string>)[status] ?? label : label;
  return <View style={{ alignSelf: 'flex-start', backgroundColor: bg, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 }}><T size={13} bold color={fg}>{text}</T></View>;
};
export const ErrorLine = ({ text }: { text: string }) => text ? <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', gap: 8, backgroundColor: C.danger, borderRadius: 12, padding: 12 }}><Icon name="close" size={18} color={C.red} /><T size={15} color="#7A2112" style={{ flex: 1 }}>{text}</T></View> : null;
export const niceDate = (iso: string) => { if (!iso) return ''; const [y, m, d] = iso.slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }); };
export const shortPlace = (a: string | null) => (a ?? '').split(',')[0];

// Reviews: a row of stars to pick from, and one review as it reads on a profile.
export type Review = { id: string; rating: number; comment: string; customerName: string; createdAt: string; moveDate?: string | null; verified: boolean; moverReply: string };
export function StarPicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return <View accessibilityRole="adjustable" accessibilityLabel={`${value || 'No'} stars`} style={{ flexDirection: 'row', gap: 6 }}>{[1, 2, 3, 4, 5].map((n) => <Pressable key={n} accessibilityRole="button" accessibilityLabel={`${n} star${n > 1 ? 's' : ''}`} hitSlop={4} onPress={() => { tap(); onChange(n); }} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}><Icon name="star" size={38} color={n <= value ? '#F2B632' : C.border} /></Pressable>)}</View>;
}
export const StarRow = ({ n, size = 16 }: { n: number; size?: number }) => <View accessible accessibilityLabel={`${n} out of 5 stars`} style={{ flexDirection: 'row', gap: 2 }}>{[1, 2, 3, 4, 5].map((i) => <Icon key={i} name="star" size={size} color={i <= n ? '#F2B632' : C.border} />)}</View>;
export function ReviewCard({ r, mover }: { r: Review; mover?: string }) {
  const when = (r.moveDate || r.createdAt || '').slice(0, 10);
  return <View style={{ paddingVertical: 14, borderBottomWidth: 1, borderColor: C.line, gap: 6 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><StarRow n={r.rating} /><T bold size={15} style={{ flex: 1 }}>{r.customerName}</T>{r.verified && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Icon name="check" size={13} color={C.green} /><T size={12} bold color={C.ink2}>Booked on PackRocket</T></View>}</View>
    {!!r.comment && <T>{r.comment}</T>}
    {!!when && <T size={13} color={C.mut}>{r.moveDate ? 'Moved ' : ''}{niceDate(when)}</T>}
    {!!r.moverReply && <View style={{ borderLeftWidth: 2, borderColor: C.border, paddingLeft: 12, marginTop: 4 }}><T size={14} bold>{mover ? `${mover} replied` : 'Mover replied'}</T><T size={15}>{r.moverReply}</T></View>}
  </View>;
}
