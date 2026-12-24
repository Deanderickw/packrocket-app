import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { H, Segments } from '../../ui/kit';
import { MoverCalendar } from '../../ui/mover/Calendar';
import { MoverHistory } from '../../ui/mover/History';
import { useTabSpace } from '../../ui/TabBar';

// The Calendar tab: booked moves and days off, or the full history of moves and requests.
export default function CalendarTab() {
  const { top } = useSafeAreaInsets(), space = useTabSpace(), [view, setView] = useState<'Calendar' | 'History'>('Calendar');
  return <ScrollView keyboardShouldPersistTaps="handled" style={{ backgroundColor: '#fff' }} contentContainerStyle={{ paddingTop: top + 8, paddingHorizontal: 20, paddingBottom: space + 28, gap: 18 }}>
    <H size={34}>{view}</H>
    <Segments options={['Calendar', 'History'] as const} value={view} onChange={setView} />
    <View>{view === 'Calendar' ? <MoverCalendar /> : <MoverHistory />}</View>
  </ScrollView>;
}
