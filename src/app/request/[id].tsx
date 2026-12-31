import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Linking, Platform, ScrollView, useWindowDimensions, View } from 'react-native';
import { daysUntil, money } from '../../lib/load';
import { showPhone } from '../../lib/phone';
import { api, offerLine, truckFor, useLive } from '../../lib/live';
import { back, Btn, Dock, Empty, H, T, Top, Truck } from '../../ui/kit';
import { ErrorLine, Field, niceDate, ReviewCard, StarPicker, StatusChip } from '../../ui/form';
import { C } from '../../ui/theme';
import { column, PAGE, READ, useLayout } from '../../lib/layout';

// One request, as the customer follows it from sent to booked.
export default function RequestScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(), { width } = useWindowDimensions(), { wide } = useLayout(), { data, reload, loading } = useLive(api.requests, 12000, true, 'requests'), r = data?.find((x) => x.id === id);
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false), [stars, setStars] = useState(0), [words, setWords] = useState(''), [editing, setEditing] = useState(false);
  if (!data) return <View style={{ flex: 1, justifyContent: 'center', backgroundColor: '#fff' }}><ActivityIndicator color={C.green} /></View>;
  // A request that was just sent isn't in the saved list yet: wait for the fresh list before saying it's gone.
  if (!r) return loading || !data ? <View style={{ flex: 1, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={C.green} /></View> : <Empty title="Request not found" text="It may have been removed." action="Go back" onPress={back} />;
  const m = truckFor(r), o = r.offer, left = daysUntil(r.moveDate);
  const cancel = () => {
    const run = async () => { setBusy(true); try { await api.cancel(r.id); await reload(); } catch (e: any) { setErr(e.message); } setBusy(false); };
    if (Platform.OS === 'web') return run();
    Alert.alert(r.status === 'booked' ? `Cancel with ${r.moverName}?` : 'Cancel this request?', `${r.moverName} will be told right away.`, [{ text: 'Keep it', style: 'cancel' }, { text: 'Cancel it', style: 'destructive', onPress: run }]);
  };
  // Hiring accepts the mover's price and date. It's free; the customer pays the mover directly.
  const hire = () => {
    const run = async () => { setBusy(true); setErr(''); try { await api.hire(r.id); await reload(); router.push({ pathname: '/booked', params: { lead: r.id } }); } catch (e: any) { setErr(e.message); } setBusy(false); };
    if (Platform.OS === 'web') return run();
    Alert.alert(`Hire ${r.moverName}?`, `You're accepting their price${o?.window ? ` and ${o.window} arrival` : ''}. You'll pay them directly.`, [{ text: 'Not yet', style: 'cancel' }, { text: 'Hire', onPress: run }]);
  };
  const title = { sent: 'Request sent', offered: `${r.moverName} can take your move`, booked: left > 0 ? `${left} days to go` : left === 0 ? 'Move day' : 'Moved in', declined: `${r.moverName} isn't available`, cancelled: 'Canceled', completed: 'Done' }[r.status];
  const rows: [string, string][] = [['Day', niceDate(r.moveDate)], ['Arrival', o?.window || r.preferredTime], ['From', r.pickupAddress], ['To', r.dropoffAddress]].filter((x): x is [string, string] => !!x[1]);
  return <View style={{ flex: 1, backgroundColor: '#fff' }}><ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" contentContainerStyle={{ paddingBottom: 30 }}>
    {wide ? <View style={{ backgroundColor: m.tint }}><Top bg={m.tint} max={PAGE - 64} /><View style={[column(PAGE), { flexDirection: 'row', alignItems: 'flex-end', gap: 24, paddingHorizontal: 32, paddingTop: 8 }]}><View style={{ flex: 1, gap: 8, paddingBottom: 28 }}><StatusChip status={r.status} /><H size={32}>{title}</H></View><Truck m={m} w={Math.min(440, width * 0.42)} /></View></View>
      // iPad: title beside a smaller truck, and the details in a readable column below.
      : <View style={{ backgroundColor: m.tint }}><Top bg={m.tint} /><View style={{ paddingHorizontal: 20, paddingTop: 12, gap: 8 }}><StatusChip status={r.status} /><H size={32}>{title}</H></View><Truck m={m} w={width} /></View>}
    <View style={[{ padding: 20, gap: 14 }, column(READ)]}>
      {r.status === 'sent' && <T size={17}>{r.moverName} has your date, addresses and item list. You'll get an email and see their answer here.</T>}
      {r.status === 'declined' && <><T size={17}>They can't do that day. Ask another mover; your list is still saved.</T><Btn title="Find another mover" onPress={() => router.push('/movers')} /></>}
      {o && (r.status === 'offered' || r.status === 'booked') && <>
        {!!o.message && <View style={{ backgroundColor: C.fill, borderRadius: 20, borderTopLeftRadius: 6, padding: 16 }}><T>{o.message}</T></View>}
        <View style={{ borderTopWidth: 2, borderColor: C.ink }}>{rows.map(([k, v]) => <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 16, paddingVertical: 12, borderBottomWidth: 1, borderColor: C.line }}><T color={C.mut}>{k}</T><T bold style={{ flex: 1, textAlign: 'right' }}>{v}</T></View>)}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, paddingVertical: 14 }}><View style={{ flex: 1 }}><T bold>{offerLine(o)}</T><T size={14} color={C.mut}>{o.pricing === 'hourly' ? 'Final bill is hours worked' : 'Agreed up front'}, paid to the mover on move day</T></View><H size={32}>{money(o.total)}</H></View></View></>}
      {(r.status === 'booked' || (r.status === 'offered' && r.connected)) && <View style={{ gap: 10 }}><Btn kind={r.status === 'offered' ? 'soft' : undefined} title={`Message ${r.moverName}`} onPress={() => router.push({ pathname: '/thread', params: { lead: r.id } })} />{!!r.moverPhone && <Btn kind="soft" title={`Call ${showPhone(r.moverPhone)}`} onPress={() => Linking.openURL(`tel:${r.moverPhone}`)} />}</View>}
      {(r.canReview || editing) && <View style={{ borderWidth: 1, borderColor: '#D0D0D0', borderRadius: 16, padding: 16, gap: 12 }}>
        <H size={22}>How did {r.moverName} do?</H><T size={15} color={C.mut}>Your review shows on their profile with your first name. It helps other people pick a good crew.</T>
        <StarPicker value={stars} onChange={setStars} />
        <Field label="A few words (optional)" value={words} onChange={setWords} lines={3} placeholder="On time, careful with the stairs, nothing broken." />
        <Btn title={busy ? 'Posting' : 'Post review'} disabled={!stars || busy} onPress={async () => { setBusy(true); setErr(''); try { await api.review(r.id, stars, words.trim()); setEditing(false); await reload(); } catch (e: any) { setErr(e.message); } setBusy(false); }} />
      </View>}
      {!!r.review && !editing && <View><H size={20}>Your review</H><ReviewCard r={r.review} mover={r.moverName} /><T size={15} bold color={C.green} onPress={() => { setStars(r.review!.rating); setWords(r.review!.comment); setEditing(true); }} style={{ paddingVertical: 10 }}>Edit your review</T></View>}
      <ErrorLine text={err} />
      {['sent', 'offered', 'booked'].includes(r.status) && !r.canReview && !r.review && <T bold color={C.red} onPress={busy ? undefined : cancel} style={{ paddingVertical: 12 }}>{r.status === 'booked' ? 'Cancel this move' : 'Cancel this request'}</T>}
    </View></ScrollView>
    {r.status === 'offered' && <Dock>{r.connected ? <Btn title={busy ? 'Hiring' : `Hire ${r.moverName}`} disabled={busy} onPress={hire} /> : <Btn title={`Connect with ${r.moverName}`} onPress={() => router.push({ pathname: '/pay', params: { lead: r.id } })} />}</Dock>}
  </View>;
}
