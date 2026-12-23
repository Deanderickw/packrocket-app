import { useMemo } from 'react';
import { View } from 'react-native';
import MapView, { Circle, Marker } from 'react-native-maps';
import { placed, type ServiceArea } from '../lib/serviceArea';
import { C } from './theme';

// The towns a mover lists, as small green dots. A radius ring shows only for movers who gave a radius
// and no towns, so the map never claims more than the mover said.
export function ServiceMap({ area, height, interactive }: { area: ServiceArea; height?: number; interactive?: boolean }) {
  const pts = placed(area);
  const region = useMemo(() => {
    const lat = [...pts.map((p) => p.lat!), ...(area.base ? [area.base.lat] : [])], lng = [...pts.map((p) => p.lng!), ...(area.base ? [area.base.lng] : [])];
    if (!lat.length) return undefined;
    const ring = !pts.length && area.radiusMiles ? area.radiusMiles / 69 : 0;
    const la = Math.min(...lat) - ring, lb = Math.max(...lat) + ring, oa = Math.min(...lng) - ring * 1.2, ob = Math.max(...lng) + ring * 1.2;
    return { latitude: (la + lb) / 2, longitude: (oa + ob) / 2, latitudeDelta: Math.max(0.25, (lb - la) * 1.5), longitudeDelta: Math.max(0.25, (ob - oa) * 1.5) };
  }, [area]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!region) return null;
  return <View style={{ height, flex: height ? undefined : 1, overflow: 'hidden', borderRadius: height ? 14 : 0 }} pointerEvents={interactive ? 'auto' : 'none'}>
    <MapView style={{ flex: 1 }} initialRegion={region} scrollEnabled={!!interactive} zoomEnabled={!!interactive} rotateEnabled={false} pitchEnabled={false} showsPointsOfInterests={false} toolbarEnabled={false}>
      {!pts.length && area.base && area.radiusMiles ? <Circle center={{ latitude: area.base.lat, longitude: area.base.lng }} radius={area.radiusMiles * 1609} strokeColor="rgba(0,133,62,0.55)" fillColor="rgba(0,133,62,0.10)" strokeWidth={1.5} /> : null}
      {pts.map((p) => <Marker key={`${p.name}${p.lat}`} coordinate={{ latitude: p.lat!, longitude: p.lng! }} title={interactive ? p.name : undefined} description={interactive ? p.state : undefined} tracksViewChanges={false} anchor={{ x: 0.5, y: 0.5 }}>
        <View style={{ width: 14, height: 14, borderRadius: 14, backgroundColor: C.green, borderWidth: 2, borderColor: '#fff' }} />
      </Marker>)}
      {!pts.length && area.base ? <Marker coordinate={{ latitude: area.base.lat, longitude: area.base.lng }} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false}><View style={{ width: 14, height: 14, borderRadius: 14, backgroundColor: C.green, borderWidth: 2, borderColor: '#fff' }} /></Marker> : null}
    </MapView>
  </View>;
}
