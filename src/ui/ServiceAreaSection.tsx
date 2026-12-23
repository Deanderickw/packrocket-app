import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { loadServiceArea, sampleArea, summary, type ServiceArea } from '../lib/serviceArea';
import type { Mover } from '../lib/types';
import { Btn, H, Icon, T } from './kit';
import { ServiceMap } from './ServiceMap';
import { C } from './theme';

// The profile's compact service area: a small map, one summary line, long-distance service on its own line,
// and a button to the full map. `listingId` is the mover's PackRocket record; sample movers have none.
export function ServiceAreaSection({ m, listingId }: { m: Mover; listingId?: string }) {
  const [area, setArea] = useState<ServiceArea | null>(listingId ? null : sampleArea(m));
  useEffect(() => { if (listingId) loadServiceArea(listingId).then(setArea).catch(() => setArea(sampleArea(m))); }, [listingId]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!area) return null;
  const hasMap = area.towns.some((t) => t.lat != null) || !!area.base;
  return <View style={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 20, gap: 12 }}>
    <H>Service area</H>
    {hasMap && <ServiceMap area={area} height={150} />}
    <View style={{ flexDirection: 'row', gap: 12 }}><Icon name="pin" /><T style={{ flex: 1 }}>{summary(area, m)}</T></View>
    {area.longDistance && <View style={{ flexDirection: 'row', gap: 12 }}><Icon name="truck" /><T style={{ flex: 1 }}>Also takes long-distance and out-of-state moves</T></View>}
    {(area.towns.length > 0 || hasMap) && <Btn kind="soft" title="View service area" onPress={() => router.push({ pathname: '/service-area/[id]', params: { id: listingId ?? m.id, sample: listingId ? undefined : '1' } })} />}
  </View>;
}
