import { useRef } from 'react';
import { useStore } from '../lib/store';
import { back, Btn } from '../ui/kit';
import { ItemsEditor } from '../ui/ItemsEditor';

// Opened from the request form. Done goes straight back to that same form, with the mover and
// everything typed still there. Back undoes the changes made here and returns too.
export default function EditItems() {
  const s = useStore(), before = useRef(s.move.items);
  const cancel = () => { s.edit({ items: before.current }); back(); };
  return <ItemsEditor sheet onCancel={cancel} footer={(n) => <Btn title={n ? `Done, ${n} ${n === 1 ? 'item' : 'items'} in the truck` : 'Add an item to continue'} disabled={!n} onPress={back} />} />;
}
