import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { loadServiceArea, sampleArea, type ServiceArea } from '../lib/serviceArea';
import type { Mover } from '../lib/types';
import { Btn, H } from './kit';
import { ServicePreview } from './ServiceMap';

// The profile's service area stays small: a map preview and one button. Town names and the full
// list live on the full map. `listingId` is the mover's PackRocket record; sample movers have none.
export function ServiceAreaSection({ m, listingId }: { m: Mover; listingId?: string }) {
  const [area, setArea] = useState<ServiceArea | null>(listingId ? null : sampleArea(m));
  useEffect(() => { if (listingId) loadServiceArea(listingId).then(setArea).catch(() => setArea(sampleArea(m))); }, [listingId]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!area) return null;
  const towns = area.towns ?? [], hasMap = towns.some((t) => t.lat != null) || !!area.base;
  if (!hasMap && !towns.length) return null;
  const open = (list: boolean) => router.push({ pathname: '/service-area/[id]', params: { id: listingId ?? m.id, sample: listingId ? undefined : '1', list: list ? '1' : undefined } });
  return <View style={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 20, gap: 12 }}>
    <H>Service area</H>
    {hasMap && <ServicePreview area={area} height={160} onPress={() => open(false)} />}
    <Btn kind="outline" title="View service area" onPress={() => open(true)} />
  </View>;
}
