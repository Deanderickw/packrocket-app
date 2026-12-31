import { useState, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThreadView } from './ThreadView';
import { useLayout } from '../lib/layout';
import { Conversations } from './Conversations';
import { Empty, H, Icon, T } from './kit';
import { useTabSpace } from './TabBar';
import { C } from './theme';

// The Messages tab for customers and movers. iPhone: the list, and a chat opens on its own screen.
// iPad: the list on the left and the open chat on the right, the way Mail and Messages work.
export function Inbox({ role, note, extra }: { role: 'customer' | 'mover'; note: string; extra?: ReactNode }) {
  const { top } = useSafeAreaInsets(), space = useTabSpace(), { wide } = useLayout(), [sel, setSel] = useState<string>();
  const footer = <View style={{ flexDirection: 'row', gap: 10, marginTop: 20 }}><Icon name="lock" size={18} color={C.mut} /><T size={15} color={C.mut} style={{ flex: 1 }}>{note}</T></View>;
  if (!wide) return <ScrollView style={{ backgroundColor: '#fff' }} contentContainerStyle={{ paddingTop: top + 8, paddingHorizontal: 20, paddingBottom: space + 28 }}><H size={34}>Messages</H>
    <Conversations role={role} />{footer}{extra}
  </ScrollView>;
  return <View style={{ flex: 1, flexDirection: 'row', backgroundColor: '#fff', paddingTop: top }}>
    <ScrollView style={{ width: 360, flexGrow: 0, borderRightWidth: 1, borderColor: C.line }} contentContainerStyle={{ paddingTop: 8, paddingHorizontal: 20, paddingBottom: space + 28 }}><H size={34}>Messages</H>
      <Conversations role={role} onOpen={setSel} selected={sel} />{footer}{extra}
    </ScrollView>
    <View style={{ flex: 1 }}>{sel ? <ThreadView key={sel} lead={sel} pane bottomGap={space + 8} /> : <Empty title="No chat open" text={note} />}</View>
  </View>;
}
