import { useTabSpace } from '../../ui/TabBar';
import { SERVICES } from '../../lib/services';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { ActivityIndicator, Image, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { daysUntil, estimate, measure, money, shortDate } from '../../lib/load';
import { api, truckFor, useLive } from '../../lib/live';
import type { Mover } from '../../lib/types';
import { useStore } from '../../lib/store';
import { useAuth } from '../../lib/auth';
import { useLanded } from '../../ui/launchState';
import { Art, Btn, H, Icon, LoadedTruck, Round, Stars, T, Thumb, Truck } from '../../ui/kit';
import { C } from '../../ui/theme';
import { column, PAGE, useLayout } from '../../lib/layout';

const JOBS = SERVICES.filter((x) => x.featured);
export default function Home() {
  const { top } = useSafeAreaInsets(), space = useTabSpace(), { width } = useWindowDimensions(), s = useStore(), { move } = s, L = measure(move.items, move.other);
  const { wide, gutter, cols, cell } = useLayout(), px = wide ? gutter : 20;
  const landed = useLanded(), { session } = useAuth();
  // A signed-in customer's real booking and requests come from PackRocket's server, so they show
  // up after reopening the app, signing in again or switching accounts.
  const real = session?.role === 'customer', today = new Date().toLocaleDateString('en-CA');
  const { data: reqs } = useLive(api.requests, 30000, real, 'requests');
  const rb = real ? (reqs ?? []).filter((r) => r.status === 'booked' && r.moveDate >= today).sort((a, b) => a.moveDate.localeCompare(b.moveDate))[0] : undefined;
  const ro = real && !rb ? (reqs ?? []).find((r) => (r.status === 'offered' || r.status === 'sent') && r.moveDate >= today) : undefined;
  const mine = rb ? { ...truckFor(rb), name: rb.moverName } as unknown as Mover : undefined, booked = !!rb && mine;
  const date = rb?.moveDate ?? move.date, win = rb ? rb.offer?.window || rb.preferredTime : move.window, price = rb?.offer?.total;
  const status = rb ? 'booked' : ro ? (ro.status === 'offered' ? 'offer' : 'sent') : 'plan';
  const left = daysUntil(date), stairs = move.from && move.to, dated = !!date;
  // Before there's a date, the header follows where they are in planning instead of counting down.
  const title = status === 'plan' && !dated ? (L.count ? 'Pick your moving day' : "Let's plan your move") : booked || status === 'plan' ? (left > 0 ? `${left} days to go` : left === 0 ? 'Today is the day' : 'Pick a new date') : status === 'sent' ? 'Request sent' : 'You have an offer';
  const main: [string, () => void] = booked ? ['Message mover', () => router.push(rb ? { pathname: '/thread', params: { lead: rb.id } } : '/thread')] : ro ? [ro.status === 'offered' ? 'See the offer' : 'View request', () => router.push(`/request/${ro.id}`)] : !L.count ? ['Add my items', () => router.push('/items')] : !dated ? ['Pick a date', () => router.push('/details')] : ['Find my mover', () => router.push('/movers')];
  const sub = booked ? `Hired · ${mine!.name} arrives ${shortDate(date)}${win ? `, ${win}` : ''}${price ? ` · ${money(price)}` : ''}` : !dated ? (L.count ? `${L.count} items, ${L.pct}% of a 16 ft truck. Saved on this phone.` : 'Add what you’re moving to see what fits, then find a crew.') : stairs ? `${move.fromNote.split(',')[0] || move.from} to ${move.toNote.split(',')[0] || move.to}, ${shortDate(move.date)}` : `Moving ${shortDate(move.date)}`;
  const buttons = <><Btn kind="white" title={main[0]} onPress={main[1]} style={{ flex: 1.35 }} /><Btn kind="night" title={booked ? 'Details' : `${L.count} items`} onPress={() => router.push(rb ? `/request/${rb.id}` : booked ? '/moves' : '/items')} style={{ flex: 1 }} /></>;
  const truckW = Math.min(520, (Math.min(width, PAGE) - gutter * 2) * 0.48), mc = cols(200, 4), sc = Math.min(JOBS.length, cols(150, 5));
  return <ScrollView style={{ backgroundColor: '#fff' }} contentContainerStyle={{ paddingBottom: space + 28 }} bounces={false}><StatusBar style="light" />
    <View style={{ backgroundColor: C.green, paddingTop: top + 6 }}>
      <View style={[column(PAGE), { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: wide ? gutter : 16 }]}><Image source={require('../../../assets/logo.png')} accessibilityLabel="PackRocket" style={{ height: 28, width: 112, opacity: landed ? 1 : 0 }} resizeMode="contain" /><View style={{ flexDirection: 'row', gap: 8 }}><Round icon="bell" label="Updates" onPress={() => router.push('/updates')} bg="rgba(0,0,0,.18)" color="#fff" />{session ? <Round icon="user" label="Profile" onPress={() => router.push('/settings')} bg="rgba(0,0,0,.18)" color="#fff" /> : <Pressable accessibilityRole="button" onPress={() => router.push('/auth')} style={{ height: 44, borderRadius: 99, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,.18)' }}><T bold color="#fff">Sign in</T></Pressable>}</View></View>
      {wide ? <>
        {/* iPad: headline and buttons on the left, the truck on the right, all on the road. */}
        <View style={[column(PAGE), { paddingHorizontal: gutter, flexDirection: 'row', alignItems: 'flex-end', gap: 32, paddingTop: 18 }]}>
          <View style={{ flex: 1, gap: 14, paddingBottom: 34 }}><H size={48} color="#fff">{title}</H><T size={19} color={C.onGreen}>{sub}</T>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 10, maxWidth: 460 }}>{buttons}</View></View>
          <View style={{ width: truckW, marginBottom: 8 }}>{!booked && <View style={{ alignItems: 'flex-end', marginBottom: 6 }}><H size={21} color="#fff">{L.pct}% full</H><T size={13} color={C.onGreen}>16 ft truck</T></View>}{booked ? <Truck m={mine!} w={truckW} /> : <LoadedTruck items={move.items} w={truckW} />}</View>
        </View>
        <View style={{ height: 22, marginTop: -22, backgroundColor: C.night, zIndex: -1 }} /><View style={{ height: 18, backgroundColor: C.night }} />
      </> : <>
      <View style={{ paddingHorizontal: 20, paddingTop: 10 }}><H size={40} color="#fff">{title}</H><T size={17} color={C.onGreen} style={{ marginTop: 6 }}>{sub}</T></View>
      <View style={{ height: width * 0.5, justifyContent: 'flex-end' }}>
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 22, backgroundColor: C.night }} />
        <View style={{ marginLeft: -4, marginBottom: 8 }}>{booked ? <Truck m={mine!} w={width + 6} /> : <LoadedTruck items={move.items} w={width + 6} />}</View>
        {!booked && <View style={{ position: 'absolute', right: 16, top: 4, alignItems: 'flex-end' }}><H size={21} color="#fff">{L.pct}% full</H><T size={13} color={C.onGreen}>16 ft truck</T></View>}
      </View>
      <View style={{ backgroundColor: C.night, flexDirection: 'row', gap: 10, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 18 }}>{buttons}</View></>}
    </View>
    <View style={column(PAGE)}>
    <View style={{ flexDirection: 'row', gap: 10, padding: px, paddingBottom: 6 }}>
      <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/movers', params: { mode: 'List' } })} style={{ flex: 1, height: 50, borderRadius: 15, backgroundColor: C.fill, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14 }}><Icon name="search" size={20} color={C.mut} /><T color="#5F6368">Search movers or jobs</T></Pressable>
      <Round icon="map" label="Open map" size={50} onPress={() => router.push({ pathname: '/movers', params: { mode: 'Map' } })} /></View>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: px, height: 52 }}><H>{booked ? 'Need another crew?' : s.place ? `Near ${s.place}` : 'Movers on PackRocket'}</H><Pressable accessibilityRole="button" onPress={() => router.push('/movers')} hitSlop={12}><T bold color={C.green}>See all</T></Pressable></View>
    {s.loading ? <ActivityIndicator color={C.green} style={{ height: 120 }} /> : s.movers.length && wide ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16, paddingHorizontal: px }}>{s.movers.filter((m) => m.id !== (rb ? rb.listingId : booked ? mine!.id : '')).slice(0, mc * 2).map((m) => <Pressable key={m.id} accessibilityRole="button" accessibilityLabel={`${m.name}, ${estimate(m, move.items, move.other).label}`} onPress={() => router.push(`/mover/${m.id}`)} style={{ width: cell(mc) }}><Thumb m={m} w={cell(mc)} h={cell(mc) * 0.56} /><View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginTop: 9 }}><T bold numberOfLines={1} style={{ flex: 1 }}>{m.name}</T><Stars m={m} size={15} /></View><T size={15} color={C.mut}>{estimate(m, move.items, move.other).label}</T></Pressable>)}</View>
      : s.movers.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 20 }}>{s.movers.filter((m) => m.id !== (rb ? rb.listingId : booked ? mine!.id : '')).slice(0, 8).map((m) => <Pressable key={m.id} accessibilityRole="button" accessibilityLabel={`${m.name}, ${estimate(m, move.items, move.other).label}`} onPress={() => router.push(`/mover/${m.id}`)} style={{ width: 206 }}><Thumb m={m} w={206} h={116} /><View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginTop: 9 }}><T bold numberOfLines={1} style={{ flex: 1 }}>{m.name}</T><Stars m={m} size={15} /></View><T size={15} color={C.mut}>{estimate(m, move.items, move.other).label}</T></Pressable>)}</ScrollView>
      : <View style={{ paddingHorizontal: px, gap: 12, maxWidth: wide ? 560 : undefined }}><T color={C.mut}>{s.loading ? (s.waking ? 'Waking up PackRocket. This can take up to a minute.' : 'Finding movers…') : s.failed ? 'PackRocket is taking a while. Our server may still be waking up. Try again in a moment.' : s.place ? `No movers listed near ${s.place} yet. Look farther or pick another place.` : 'Set your location to find movers near you.'}</T>{!s.loading && <Btn kind="soft" title={s.failed ? 'Try again' : s.place ? 'Change location' : 'Set your location'} onPress={s.failed ? s.retry : () => router.push('/place')} />}</View>}
    <View style={{ padding: px, paddingTop: 26 }}><H style={{ marginBottom: 10 }}>Just need a hand?</H><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{JOBS.map(({ id, short: name, art, label }) => <Pressable key={id} accessibilityRole="button" accessibilityLabel={`Find movers for ${label.toLowerCase()}`} onPress={() => router.push({ pathname: '/movers', params: { service: id } })} style={{ width: wide ? (Math.min(width, PAGE) - px * 2 - 10 * (sc - 1)) / sc : (width - 50) / 2, height: wide ? 104 : 92, borderRadius: 18, backgroundColor: C.fill, padding: 14, overflow: 'hidden' }}><T bold style={{ maxWidth: 76, lineHeight: 20 }}>{name}</T><View style={{ position: 'absolute', right: 8, bottom: 10 }}><Art name={art} w={74} h={58} /></View></Pressable>)}</View>
      <Pressable accessibilityRole="button" onPress={() => router.push('/services')} style={{ height: 44, flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', marginTop: 6 }}><T bold color={C.green}>See all services</T><Icon name="chev" size={16} color={C.green} /></Pressable></View>
    </View>
  </ScrollView>;
}
