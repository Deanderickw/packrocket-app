import type { ReactNode } from 'react';
import { Pressable, ScrollView, Switch, View } from 'react-native';
import type { IconName } from './icons';
import { back, H, Icon, Round, T, tap, useTopGap } from './kit';
import { C } from './theme';
import { column } from '../lib/layout';

// The pieces every settings screen shares: a header with Back, grouped rows, and switches.
export function Screen({ title, children, onBack = back }: { title: string; children: ReactNode; onBack?: () => void }) {
  const top = useTopGap();
  return <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets keyboardDismissMode="interactive" style={{ backgroundColor: '#fff' }} contentContainerStyle={[{ padding: 20, paddingTop: top, paddingBottom: 48, gap: 22 }, column()]}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Round icon="back" label="Back" onPress={onBack} /><H size={28} style={{ flex: 1 }} numberOfLines={1}>{title}</H></View>
    {children}
  </ScrollView>;
}
export function Group({ title, note, children }: { title?: string; note?: string; children: ReactNode }) {
  return <View style={{ gap: 2 }}>
    {!!title && <T size={14} bold color={C.mut} style={{ marginBottom: 4 }}>{title}</T>}
    <View style={{ borderTopWidth: 1, borderColor: C.line }}>{children}</View>
    {!!note && <T size={13} color={C.mut} style={{ marginTop: 6 }}>{note}</T>}
  </View>;
}
export function Row({ icon, title, sub, onPress, danger, right }: { icon?: IconName; title: string; sub?: string; onPress?: () => void; danger?: boolean; right?: ReactNode }) {
  return <Pressable accessibilityRole={onPress ? 'button' : undefined} disabled={!onPress} onPress={onPress} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56, paddingVertical: 10, borderBottomWidth: 1, borderColor: C.line, opacity: pressed ? 0.6 : 1 })}>
    {icon && <Icon name={icon} size={20} color={danger ? C.red : C.green} />}
    <View style={{ flex: 1 }}><T bold color={danger ? C.red : C.ink}>{title}</T>{!!sub && <T size={14} color={C.mut}>{sub}</T>}</View>
    {right ?? (onPress && !danger ? <Icon name="chev" size={18} color={C.mut} /> : null)}
  </Pressable>;
}
export function Toggle({ value, onChange, label, locked }: { value: boolean; onChange: (v: boolean) => void; label: string; locked?: boolean }) {
  return <Switch accessibilityLabel={label} value={value} disabled={locked} onValueChange={onChange} trackColor={{ true: C.green, false: '#D6D6D6' }} />;
}

// A row of filter pills that scrolls sideways when the labels don't fit.
export function Chips<X extends string>({ options, value, onChange }: { options: readonly X[]; value: X; onChange: (x: X) => void }) {
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist" contentContainerStyle={{ gap: 8 }} style={{ flexGrow: 0 }}>
    {options.map((o) => { const on = o === value; return <Pressable key={o} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => { tap(); onChange(o); }} style={{ height: 38, paddingHorizontal: 16, borderRadius: 19, justifyContent: 'center', backgroundColor: on ? C.ink : C.fill }}><T size={15} bold color={on ? '#fff' : C.ink}>{o}</T></Pressable>; })}
  </ScrollView>;
}
