import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { ActivityIndicator, Image, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { daysUntil, estimate, measure, shortDate } from '../../lib/load';
import { useStore } from '../../lib/store';
import { useAuth } from '../../lib/auth';
import { Art, Btn, H, Icon, LoadedTruck, Round, Stars, T, Thumb, Truck } from '../../ui/kit';
import type { ArtName } from '../../ui/art';
import { C } from '../../ui/theme';

const JOBS: [string, ArtName, string][] = [['Packing', 'it-box', 'packing'], ['Piano', 'it-piano', 'piano'], ['Tight stairs', 'it-sofa', 'stairs'], ['Storage run', 'it-dresser', 'storage']];
export default function Home() {
  const { top } = useSafeAreaInsets(), { width } = useWindowDimensions(), s = useStore(), { move } = s, L = measure(move.items);
  const mine = s.mover(move.moverId), booked = move.status === 'booked' && mine, left = daysUntil(move.date), stairs = move.from && move.to;
  const { session } = useAuth(), dated = !!move.date;
  // Before there's a date, the header follows where they are in planning instead of counting down.
  const title = move.status === 'plan' && !dated ? (L.count ? 'Pick your moving day' : "Let's plan your move") : booked || move.status === 'plan' ? (left > 0 ? `${left} days to go` : left === 0 ? 'Today is the day' : 'Pick a new date') : move.status === 'sent' ? 'Request sent' : 'You have an offer';
  const main: [string, () => void] = booked ? ['Message crew', () => router.push('/thread')] : move.status !== 'plan' ? [move.status === 'offer' ? 'See the offer' : 'View request', () => router.push('/offer')] : !L.count ? ['Add my stuff', () => router.push('/items')] : !dated ? ['Pick a date', () => router.push('/details')] : ['Find my mover', () => router.push('/movers')];
  return <ScrollView style={{ backgroundColor: '#fff' }} contentContainerStyle={{ paddingBottom: 28 }} bounces={false}><StatusBar style="light" />
    <View style={{ backgroundColor: C.green, paddingTop: top + 6 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16 }}><Image source={require('../../../assets/logo.png')} accessibilityLabel="PackRocket" style={{ height: 28, width: 112 }} resizeMode="contain" /><View style={{ flexDirection: 'row', gap: 8 }}><Round icon="bell" label="Updates" onPress={() => router.push('/updates')} bg="rgba(0,0,0,.18)" color="#fff" />{session ? <Round icon="user" label="Profile" onPress={() => router.push('/settings')} bg="rgba(0,0,0,.18)" color="#fff" /> : <Pressable accessibilityRole="button" onPress={() => router.push('/auth')} style={{ height: 44, borderRadius: 99, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,.18)' }}><T bold color="#fff">Sign in</T></Pressable>}</View></View>
      <View style={{ paddingHorizontal: 20, paddingTop: 10 }}><H size={40} color="#fff">{title}</H><T size={17} color={C.onGreen} style={{ marginTop: 6 }}>{booked ? `${mine.name} arrives ${shortDate(move.date)}, ${move.window}` : !dated ? (L.count ? `${L.count} items, ${L.pct}% of a 16 ft truck. Saved on this phone.` : 'Add your stuff to see what fits, then find a crew.') : stairs ? `${move.fromNote.split(',')[0] || move.from} to ${move.toNote.split(',')[0] || move.to}, ${shortDate(move.date)}` : `Moving ${shortDate(move.date)}`}</T></View>
      <View style={{ height: width * 0.5, justifyContent: 'flex-end' }}>
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 22, backgroundColor: C.night }} />
        <View style={{ marginLeft: -4, marginBottom: 8 }}>{booked ? <Truck m={mine} w={width + 6} /> : <LoadedTruck items={move.items} w={width + 6} />}</View>
        {!booked && <View style={{ position: 'absolute', right: 16, top: 4, alignItems: 'flex-end' }}><H size={21} color="#fff">{L.pct}% full</H><T size={13} color={C.onGreen}>16 ft truck</T></View>}
      </View>
      <View style={{ backgroundColor: C.night, flexDirection: 'row', gap: 10, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 18 }}><Btn kind="white" title={main[0]} onPress={main[1]} style={{ flex: 1.35 }} /><Btn kind="night" title={booked ? 'Move plan' : `${L.count} items`} onPress={() => router.push(booked ? '/moves' : '/items')} style={{ flex: 1 }} /></View>
    </View>
    <View style={{ flexDirection: 'row', gap: 10, padding: 20, paddingBottom: 6 }}>
      <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/movers', params: { mode: 'List' } })} style={{ flex: 1, height: 50, borderRadius: 15, backgroundColor: C.fill, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14 }}><Icon name="search" size={20} color={C.mut} /><T color="#4E5F55">Search movers or jobs</T></Pressable>
      <Round icon="map" label="Open map" size={50} onPress={() => router.push({ pathname: '/movers', params: { mode: 'Map' } })} /></View>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, height: 52 }}><H>{booked ? 'Need another crew?' : s.demo ? 'Priced for your load' : s.place ? `Near ${s.place}` : 'Movers on PackRocket'}</H><Pressable accessibilityRole="button" onPress={() => router.push('/movers')} hitSlop={12}><T bold color={C.green}>See all</T></Pressable></View>
    {s.loading ? <ActivityIndicator color={C.green} style={{ height: 120 }} /> : s.movers.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 20 }}>{s.movers.filter((m) => m !== booked).slice(0, 8).map((m) => <Pressable key={m.id} accessibilityRole="button" accessibilityLabel={`${m.name}, ${estimate(m, move.items).label}`} onPress={() => router.push(`/mover/${m.id}`)} style={{ width: 206 }}><Thumb m={m} w={206} h={116} /><View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginTop: 9 }}><T bold numberOfLines={1} style={{ flex: 1 }}>{m.name}</T><Stars m={m} size={15} /></View><T size={15} color={C.mut}>{estimate(m, move.items).label}</T></Pressable>)}</ScrollView>
      : <View style={{ paddingHorizontal: 20, gap: 12 }}><T color={C.mut}>{s.failed ? 'We could not reach PackRocket. Check your connection and try again.' : s.place ? `No movers listed near ${s.place} yet. Try a bigger city close by.` : 'No movers listed yet. Check back soon.'}</T><Btn kind="soft" title={s.failed ? 'Try again' : 'Change city'} onPress={s.failed ? s.retry : () => router.push('/settings')} /></View>}
    <View style={{ padding: 20, paddingTop: 26 }}><H style={{ marginBottom: 10 }}>Just need a hand?</H><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{JOBS.map(([name, art, q]) => <Pressable key={name} accessibilityRole="button" onPress={() => router.push({ pathname: '/movers', params: { mode: 'List', q } })} style={{ width: (width - 50) / 2, height: 92, borderRadius: 18, backgroundColor: C.fill, padding: 14, overflow: 'hidden' }}><T bold style={{ maxWidth: 76, lineHeight: 20 }}>{name}</T><View style={{ position: 'absolute', right: 8, bottom: 10 }}><Art name={art} w={74} h={58} /></View></Pressable>)}</View></View>
    {!session && <Pressable accessibilityRole="button" onPress={() => router.push('/join')} style={({ pressed }) => ({ marginHorizontal: 20, marginBottom: 16, paddingVertical: 16, borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.line, flexDirection: 'row', alignItems: 'center', gap: 14, opacity: pressed ? 0.6 : 1 })}><Icon name="truck" color={C.ink} /><View style={{ flex: 1 }}><T bold>Are you a mover?</T><T size={15} color={C.mut}>Join free and get requests near you.</T></View><Icon name="chev" size={20} /></Pressable>}
    {s.demo && <T size={13} color={C.mut} style={{ paddingHorizontal: 20 }}>Demo mode. These movers are samples, and no requests or payments leave your phone.</T>}
  </ScrollView>;
}
