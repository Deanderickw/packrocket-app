import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { H, Segments } from '../../ui/kit';
import { MoverCalendar } from '../../ui/mover/Calendar';
import { MoverHistory } from '../../ui/mover/History';
import { useTabSpace } from '../../ui/TabBar';
import { column, PAGE, useLayout } from '../../lib/layout';

// The Calendar tab: booked moves and days off, or the full history of moves and requests.
export default function CalendarTab() {
  const { top } = useSafeAreaInsets(), space = useTabSpace(), { wide } = useLayout(), [view, setView] = useState<'Calendar' | 'History'>('Calendar');
  return <ScrollView keyboardShouldPersistTaps="handled" style={{ backgroundColor: '#fff' }} contentContainerStyle={[{ paddingTop: top + 8, paddingHorizontal: wide ? 32 : 20, paddingBottom: space + 28, gap: 18 }, column(PAGE)]}>
    <H size={34}>{view}</H>
    <View style={{ maxWidth: wide ? 460 : undefined }}><Segments options={['Calendar', 'History'] as const} value={view} onChange={setView} /></View>
    <View>{view === 'Calendar' ? <MoverCalendar /> : <MoverHistory />}</View>
  </ScrollView>;
}
