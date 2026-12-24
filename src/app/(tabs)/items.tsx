import { router } from 'expo-router';
import { Btn } from '../../ui/kit';
import { ItemsEditor } from '../../ui/ItemsEditor';

export default function Items() {
  return <ItemsEditor footer={(n) => <Btn title={n ? `See movers for ${n} items` : 'Add an item to start'} disabled={!n} onPress={() => router.push('/movers')} />} />;
}
