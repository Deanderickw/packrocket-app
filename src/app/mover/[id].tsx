import { getDraft } from '../../lib/unsaved';
import { serviceNames } from '../../lib/services';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image } from 'react-native';
import { call, getSession } from '../../lib/api';
import { fromApi } from '../../lib/movers';
import type { Mover } from '../../lib/types';
import { api } from '../../lib/live';
import { ReviewCard, StarRow, type Review } from '../../ui/form';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { estimate, measure, money } from '../../lib/load';
import { useStore } from '../../lib/store';
import { useAuth } from '../../lib/auth';
import { safetyMenu } from '../../lib/report';
import { ServiceAreaSection } from '../../ui/ServiceAreaSection';
import { back, Btn, Dock, Empty, H, Icon, Photo, Round, Stars, T, Truck } from '../../ui/kit';
import { C } from '../../ui/theme';
import { column, PAGE, useLayout } from '../../lib/layout';

export default function Profile() {
  const { id } = useLocalSearchParams<{ id: string }>(), s = useStore(), { session } = useAuth(), [self, setSelf] = useState<Mover | null>(null), me = id === 'me', draft = me ? getDraft() : null, m = me ? draft ?? self : s.mover(id), { top } = useSafeAreaInsets(), { width } = useWindowDimensions(), { wide, gutter } = useLayout(), truckW = wide ? Math.min(560, width * 0.55) : width + 4, [hrs, setHrs] = useState<number | null>(null);
  // /mover/me: a mover previewing their own profile the way customers see it.
  const [reviews, setReviews] = useState<{ list: Review[]; avg: number; n: number } | null>(null), listingId = me ? (draft?.id ?? self?.id) : id;
  useEffect(() => { if (listingId) api.moverReviews(listingId).then((j) => setReviews({ avg: j.averageRating, n: j.totalReviews, list: j.reviews.map((x) => ({ id: x.id, rating: x.rating, comment: x.comment, customerName: x.customer_name, createdAt: x.created_at, moveDate: x.move_date, verified: !!x.verified, moverReply: x.mover_reply || '' })) })).catch(() => {}); }, [listingId]);
  useEffect(() => { if (me) call('/api/movers/by-email', { query: { email: getSession()?.email ?? '' } }).then((r) => setSelf(fromApi(r.record))).catch(() => {}); }, [me]);
  if (me && !self) return null;
  if (!m) return <Empty title="We can't find this mover" text="They may have left PackRocket." action="Go back" onPress={back} />;
  const e = estimate(m, s.move.items, s.move.other), L = measure(s.move.items, s.move.other), h = hrs ?? e.hours, kept = s.kept.includes(m.id), mine = s.move.status !== 'plan', own = mine && s.move.moverId === m.id;
  const intro = <View style={{ padding: 20 }}>{me && <T size={14} color={draft ? '#8A5A00' : C.mut} style={{ marginBottom: 8 }}>{draft ? 'Preview with your unsaved changes. Customers see them after you save.' : 'Preview: this is what customers see'}</T>}<View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>{!!m.badge && <Image source={{ uri: m.badge }} accessibilityLabel={`${m.name} logo`} style={{ width: 52, height: 52, borderRadius: 52, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E5E5E5' }} resizeMode="contain" />}<H size={32} style={{ flex: 1 }}>{m.name}</H></View><View style={{ flexDirection: 'row', gap: 8, marginTop: 8, flexWrap: 'wrap', alignItems: 'center' }}><Stars m={m} />{!!m.city && <T color={C.mut}>{m.city}</T>}{m.verified && <View accessibilityLabel="PackRocket verified" style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Icon name="check" size={15} color={C.green} /><T size={15} bold>PackRocket verified</T></View>}</View>{!!m.about && <T style={{ marginTop: 12 }}>{m.about}</T>}</View>;
  const price = <View style={{ backgroundColor: C.green, padding: 20, borderRadius: wide ? 22 : 0 }}><T size={15} color={C.onGreen}>{L.count ? `For your ${L.count} items` : 'Pricing'}</T><H size={42} color="#fff">{m.pricing === 'hourly' && m.rate && L.count ? money(m.rate * h) : e.label}</H>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderColor: 'rgba(255,255,255,.28)' }}>{m.pricing === 'hourly' ? <><View style={{ flex: 1 }}><T color="#fff">{money(m.rate ?? 0)} an hour</T><T size={14} color={C.onGreen}>{h === e.hours ? 'Estimated time for your load' : h > e.hours ? 'If it runs longer' : 'If it goes quickly'}</T></View><Round icon="minus" label="Fewer hours" bg="rgba(0,0,0,.2)" color="#fff" onPress={() => setHrs(Math.max(2, h - 0.5))} /><T bold color="#fff" style={{ width: 62, textAlign: 'center' }}>{h} hr</T><Round icon="plus" label="More hours" bg="rgba(0,0,0,.2)" color="#fff" onPress={() => setHrs(Math.min(12, h + 0.5))} /></> : <T color="#fff" style={{ flex: 1 }}>{m.pricing === 'start' ? 'They confirm the final price before you pay anything.' : 'They read your list and send one price. It costs nothing to ask.'}</T>}</View></View>;
  const rest = <>{m.photos.length > 0 && <View style={{ paddingTop: 24 }}><H style={{ paddingHorizontal: 20, marginBottom: 10 }}>Recent work</H><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingHorizontal: 20 }}>{m.photos.map((u) => <Photo key={u} uri={u} w={282} h={211} />)}</ScrollView></View>}
    <View style={{ padding: 20, gap: 12 }}>{serviceNames(m).length > 0 && <><H>What they do</H><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{serviceNames(m).map((x) => <View key={x} style={{ borderWidth: 1, borderColor: '#D6D6D6', borderRadius: 99, paddingVertical: 8, paddingHorizontal: 14 }}><T size={15}>{x}</T></View>)}</View></>}
      {([['truck', m.crew], ['chat', m.replies]] as const).filter((x) => x[1]).map(([i, x]) => <View key={i} style={{ flexDirection: 'row', gap: 12, marginTop: 6 }}><Icon name={i} /><T style={{ flex: 1 }}>{x}</T></View>)}
      <View style={{ flexDirection: 'row', gap: 12, marginTop: 6 }}><Icon name="shield" /><View style={{ flex: 1 }}><T>{m.insurance === 'insured' ? 'Mover is insured' : m.insurance === 'on_request' ? 'Mover will show insurance upon arrival' : 'Ask this mover about insurance'}</T><T size={14} bold color={C.green} onPress={() => router.push('/safety')}>Safety and trust</T></View></View></View>
    <ServiceAreaSection m={m} listingId={listingId} />
    {!!reviews && <View style={{ paddingHorizontal: 20, paddingBottom: 10 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 2 }}><H style={{ flex: 1 }}>Reviews</H>{reviews.n > 0 && <><StarRow n={Math.round(reviews.avg)} /><T bold>{reviews.avg.toFixed(1)}</T><T color={C.mut}>({reviews.n})</T></>}</View>
      {reviews.n ? <>{reviews.list.slice(0, 2).map((r) => <ReviewCard key={r.id} r={r} mover={m.name} />)}{reviews.n > 2 && <Btn kind="soft" title={`See all ${reviews.n} reviews`} onPress={() => router.push({ pathname: '/reviews/[id]', params: { id: listingId!, name: m.name } })} style={{ marginTop: 12 }} />}</> : <T color={C.mut} style={{ marginTop: 6 }}>No reviews yet. Reviews come from customers who moved with this mover through PackRocket.</T>}</View>}</>;
  // iPad: the truck across the top, then the mover's name, price and Ask button in a column on the
  // left that stays put, with their work, services, area and reviews on the right.
  if (wide) return <View style={{ flex: 1, backgroundColor: '#fff' }}><ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
    <View style={{ height: wide ? truckW * 150 / 320 + 110 + top : 270 + top, backgroundColor: m.tint, justifyContent: 'flex-end', alignItems: wide ? 'center' : undefined }}><View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 52, backgroundColor: m.color, opacity: 0.32 }} /><View style={{ marginBottom: 24, marginLeft: -2 }}><Truck m={m} w={truckW} /></View>{!!m.cover && <Image source={{ uri: m.cover }} accessibilityLabel={`${m.name} crew`} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} resizeMode="cover" />}<View style={{ position: 'absolute', top: top + 8, left: wide ? gutter : 16, right: wide ? gutter : 16, flexDirection: 'row', justifyContent: 'space-between' }}><Round icon="back" label="Back" bg="#fff" onPress={back} />{!me && <View style={{ flexDirection: 'row', gap: 8 }}><Round icon="mark" label={kept ? 'Remove from shortlist' : 'Keep on shortlist'} bg={kept ? C.green : '#fff'} color={kept ? '#fff' : C.ink} onPress={() => s.keep(m.id)} /><Round icon="more" label="Report or block" bg="#fff" onPress={() => safetyMenu({ kind: 'mover', targetId: m.id, name: m.name, onBlock: () => { s.block(m.id); back(); } })} /></View>}</View></View>
    <View style={[column(PAGE), { flexDirection: 'row', gap: 32, paddingHorizontal: gutter - 20, alignItems: 'flex-start' }]}>
      <View style={{ width: 380, paddingBottom: 20 }}>{intro}<View style={{ paddingHorizontal: 20, gap: 14 }}>{price}{!me && <Btn title={`Ask ${m.name}`} onPress={() => router.push({ pathname: '/details', params: { mover: m.id } })} />}</View></View>
      <View style={{ flex: 1, paddingTop: 4 }}>{rest}</View>
    </View>
  </ScrollView></View>;
  return <View style={{ flex: 1, backgroundColor: '#fff' }}><ScrollView contentContainerStyle={{ paddingBottom: 28 }}>
    <View style={{ height: wide ? truckW * 150 / 320 + 110 + top : 270 + top, backgroundColor: m.tint, justifyContent: 'flex-end', alignItems: wide ? 'center' : undefined }}><View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 52, backgroundColor: m.color, opacity: 0.32 }} /><View style={{ marginBottom: 24, marginLeft: -2 }}><Truck m={m} w={truckW} /></View>{!!m.cover && <Image source={{ uri: m.cover }} accessibilityLabel={`${m.name} crew`} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} resizeMode="cover" />}<View style={{ position: 'absolute', top: top + 8, left: wide ? gutter : 16, right: wide ? gutter : 16, flexDirection: 'row', justifyContent: 'space-between' }}><Round icon="back" label="Back" bg="#fff" onPress={back} />{!me && <View style={{ flexDirection: 'row', gap: 8 }}><Round icon="mark" label={kept ? 'Remove from shortlist' : 'Keep on shortlist'} bg={kept ? C.green : '#fff'} color={kept ? '#fff' : C.ink} onPress={() => s.keep(m.id)} /><Round icon="more" label="Report or block" bg="#fff" onPress={() => safetyMenu({ kind: 'mover', targetId: m.id, name: m.name, onBlock: () => { s.block(m.id); back(); } })} /></View>}</View></View>
    {intro}
    {price}
    {rest}
  </ScrollView>
    {!me && <Dock><Btn title={`Ask ${m.name}`} onPress={() => router.push({ pathname: '/details', params: { mover: m.id } })} /></Dock>}</View>;
}
