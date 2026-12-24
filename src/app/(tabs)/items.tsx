import { router } from 'expo-router';
import { Btn } from '../../ui/kit';
import { ItemsEditor } from '../../ui/ItemsEditor';
import { useTabSpace } from '../../ui/TabBar';

export default function Items() {
  const space = useTabSpace();
  return <ItemsEditor bottom={space} footer={(n) => <Btn title={n ? `See movers for ${n} items` : 'Add an item to start'} disabled={!n} onPress={() => router.push('/movers')} />} />;
}
