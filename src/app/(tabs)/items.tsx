import { router } from 'expo-router';
import { Btn } from '../../ui/kit';
import { ItemsEditor } from '../../ui/ItemsEditor';
import { BALL_RISE, useTabSpace } from '../../ui/TabBar';

export default function Items() {
  const space = useTabSpace();
  return <ItemsEditor bottom={space} clear={BALL_RISE + 10} footer={(n) => <Btn title={n ? `See movers for ${n} ${n === 1 ? 'item' : 'items'}` : 'Add an item to start'} disabled={!n} onPress={() => router.push('/movers')} />} />;
}
