import { View } from 'react-native';
import { PASSWORD_CHECKS } from '../lib/password';
import { Icon, T } from './kit';
import { C } from './theme';

// The password rule as a short checklist that ticks off while typing.
export function PasswordRules({ value }: { value: string }) {
  return <View accessibilityLabel={`Password needs: ${PASSWORD_CHECKS.map((c) => `${c.label}${c.ok(value) ? ', done' : ''}`).join('. ')}`} style={{ gap: 4 }}>
    {PASSWORD_CHECKS.map((c) => { const ok = c.ok(value); return <View key={c.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      {ok ? <Icon name="check" size={15} color={C.green} /> : <View style={{ width: 15, height: 15, alignItems: 'center', justifyContent: 'center' }}><View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: C.faint }} /></View>}
      <T size={14} color={ok ? C.ink : C.mut}>{c.label}</T>
    </View>; })}
  </View>;
}
