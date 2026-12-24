import { Pressable, View } from 'react-native';
import { SERVICES, type ServiceId } from '../lib/services';
import { Icon, T, tap } from './kit';
import { C } from './theme';

// Cards a mover taps to say what they do. Selected cards get a green border and a check.
export function ServicePicker({ value, onChange }: { value: ServiceId[]; onChange: (v: ServiceId[]) => void }) {
  return <View style={{ gap: 8 }}>
    {SERVICES.map((s) => {
      const on = value.includes(s.id);
      return <Pressable key={s.id} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={s.label}
        onPress={() => { tap(); onChange(on ? value.filter((x) => x !== s.id) : [...value, s.id]); }}
        style={({ pressed }) => ({ minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, borderRadius: 14, borderWidth: on ? 2 : 1, borderColor: on ? C.green : C.border, backgroundColor: pressed ? C.fill : '#fff' })}>
        <View style={{ width: 24, height: 24, borderRadius: 7, borderWidth: on ? 0 : 1.5, borderColor: C.border, backgroundColor: on ? C.green : '#fff', alignItems: 'center', justifyContent: 'center' }}>{on && <Icon name="check" size={16} color="#fff" />}</View>
        <T bold={on} style={{ flex: 1 }}>{s.label}</T>
      </Pressable>;
    })}
  </View>;
}
