import { Pressable, TextInput, View, type KeyboardTypeOptions, type TextInputProps } from 'react-native';
import { Icon, T, tap } from './kit';
import { C } from './theme';

export function Field({ label, value, onChange, placeholder, lines, keyboard, secure, auto, hint, ...rest }: { label: string; value: string; onChange: (s: string) => void; placeholder?: string; lines?: number; keyboard?: KeyboardTypeOptions; secure?: boolean; auto?: TextInputProps['autoComplete']; hint?: string } & Pick<TextInputProps, 'autoCapitalize' | 'textContentType' | 'returnKeyType' | 'onSubmitEditing'>) {
  return <View style={{ gap: 5 }}>
    <T size={15} bold>{label}</T>
    <TextInput accessibilityLabel={label} value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor="#6F7F76" multiline={!!lines} keyboardType={keyboard} secureTextEntry={secure} autoComplete={auto} autoCorrect={!secure && keyboard !== 'email-address'} {...rest}
      style={{ fontSize: 16, color: C.ink, borderWidth: 1, borderColor: '#BCCBC2', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, minHeight: lines ? lines * 24 + 24 : 50, textAlignVertical: 'top' }} />
    {!!hint && <T size={14} color={C.mut}>{hint}</T>}
  </View>;
}
export function Choice({ title, sub, on, onPress }: { title: string; sub?: string; on: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => { tap(); onPress(); }} style={{ flexDirection: 'row', gap: 14, alignItems: 'center', padding: 14, borderRadius: 16, borderWidth: on ? 2 : 1, borderColor: on ? C.green : '#CBD7D0', backgroundColor: on ? C.mint : '#fff' }}>
    <View style={{ width: 24, height: 24, borderRadius: 24, borderWidth: on ? 7 : 2, borderColor: on ? C.green : '#9DB0A4' }} />
    <View style={{ flex: 1 }}><T bold>{title}</T>{!!sub && <T size={14} color={C.mut}>{sub}</T>}</View>
  </Pressable>;
}
const CHIP: Record<string, [string, string, string]> = {
  sent: ['Waiting for reply', '#F8EFE0', '#6B4423'], offered: ['Offer in', C.mint, '#0D5A2F'], booked: ['Booked', C.green, '#fff'],
  declined: ['Not available', '#EEF0EF', '#4E5F55'], cancelled: ['Canceled', '#EEF0EF', '#4E5F55'], completed: ['Done', '#EEF0EF', '#4E5F55'],
};
export const StatusChip = ({ status, mover }: { status: string; mover?: boolean }) => {
  const [label, bg, fg] = CHIP[status] ?? CHIP.sent, text = mover ? ({ sent: 'New', offered: 'Offer sent' } as Record<string, string>)[status] ?? label : label;
  return <View style={{ alignSelf: 'flex-start', backgroundColor: bg, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 }}><T size={13} bold color={fg}>{text}</T></View>;
};
export const ErrorLine = ({ text }: { text: string }) => text ? <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', gap: 8, backgroundColor: '#FBE6E2', borderRadius: 12, padding: 12 }}><Icon name="close" size={18} color="#9A2A16" /><T size={15} color="#7A2112" style={{ flex: 1 }}>{text}</T></View> : null;
export const niceDate = (iso: string) => { if (!iso) return ''; const [y, m, d] = iso.slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }); };
export const shortPlace = (a: string | null) => (a ?? '').split(',')[0];
