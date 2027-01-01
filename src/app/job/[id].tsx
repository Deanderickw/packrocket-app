import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, View } from 'react-native';
import { ITEMS, measure, money } from '../../lib/load';
import { api, useLive } from '../../lib/live';
import { fromApi } from '../../lib/movers';
import { call, getSession } from '../../lib/api';
import type { ArtName } from '../../ui/art';
import { safetyMenu } from '../../lib/report';
import { Art, back, Btn, Dock, Empty, H, Icon, Round, Segments, T, Top } from '../../ui/kit';
import type { OtherItem } from '../../lib/types';
import { ErrorLine, Field, niceDate, ReviewCard, StatusChip } from '../../ui/form';
import { useAuth } from '../../lib/auth';
import { C } from '../../ui/theme';
import { column, PAGE, useLayout } from '../../lib/layout';

const WINDOWS = ['8 to 10 AM', '10 to noon', '1 to 3 PM'];
export default function JobScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(), auth = useAuth(), signedIn = auth.ready && auth.session?.role === 'mover';
  const { wide } = useLayout();
  const { data, reload } = useLive(api.jobs, 15000, signedIn, 'jobs'), j = data?.find((x) => x.id === id);
  // Opened from the "View request" email while signed out: sign in as a mover first, then come back here.
  useEffect(() => { if (auth.ready && auth.session?.role !== 'mover') router.replace({ pathname: '/auth', params: { as: 'mover', next: `/job/${id}` } }); }, [auth.ready, auth.session?.role, id]);
  // Opening a request means it's no longer new (clears it from the Requests badge).
  useEffect(() => { if (j && !j.mover_seen_at && true) call(`/api/leads/${j.id}/seen`, { body: {} }).catch(() => {}); }, [j?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const [kind, setKind] = useState<'Hourly' | 'Fixed price'>('Hourly'), [rate, setRate] = useState(''), [hours, setHours] = useState(3), [total, setTotal] = useState(''), [win, setWin] = useState(''), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [reply, setReply] = useState<string | null>(null);
  // Start the offer from the mover's usual pricing and the size of this load.
  useEffect(() => {
    if (!j) return;
    if (j.offer_pricing) { setKind(j.offer_pricing === 'hourly' ? 'Hourly' : 'Fixed price'); setRate(String(j.offer_rate ?? '')); setHours(j.offer_hours ?? 3); setTotal(String(j.offer_total ?? '')); setWin(j.offer_window ?? ''); setMsg(j.offer_message ?? ''); return; }
    setWin(j.preferred_time ?? WINDOWS[0]); if (j.items) setHours(measure(j.items, (j.items as any)?.other).hours);
    call('/api/movers/by-email', { query: { email: getSession()?.email ?? '' } }).then((r) => { const m = fromApi(r.record); if (m.pricing === 'hourly' && m.rate) setRate(String(m.rate)); else { setKind('Fixed price'); if (m.from) setTotal(String(m.from)); } }).catch(() => {});
  }, [j?.id, j?.offer_pricing]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!signedIn || !data) return <View style={{ flex: 1, justifyContent: 'center', backgroundColor: '#fff' }}><ActivityIndicator color={C.green} /></View>;
  if (!j) return <Empty title="Request not found" text="It may have been removed." action="Go back" onPress={back} />;
  const n = j.items ? measure(j.items, (j.items as any)?.other).count : 0, open = j.status === 'sent' || j.status === 'offered';
  const r = Number(rate), t = kind === 'Hourly' ? r * hours : Number(total), ok = kind === 'Hourly' ? r > 0 && hours > 0 : t > 0;
  const act = async (f: () => Promise<unknown>) => { setBusy(true); setErr(''); try { await f(); await reload(); } catch (e: any) { setErr(e.message); } setBusy(false); };
  const send = () => act(() => api.offer(j.id, kind === 'Hourly' ? { pricing: 'hourly', rate: r, hours, window: win, message: msg } : { pricing: 'fixed', total: t, window: win, message: msg }));
  const decline = () => Platform.OS === 'web' ? act(() => api.decline(j.id)) : Alert.alert('Decline this request?', 'The customer is told you are not available.', [{ text: 'Keep it', style: 'cancel' }, { text: 'Decline', style: 'destructive', onPress: () => act(() => api.decline(j.id)) }]);
  const Row = ({ k, v }: { k: string; v?: string | null }) => v ? <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 16, paddingVertical: 11, borderBottomWidth: 1, borderColor: C.line }}><T color={C.mut}>{k}</T><T bold style={{ flex: 1, textAlign: 'right' }}>{v}</T></View> : null;
  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: '#fff' }}><Top max={wide ? PAGE - 64 : undefined} right={<Round icon="more" label="Report this customer" onPress={() => safetyMenu({ kind: 'customer', targetId: j.id, name: j.customer_name.split(' ')[0] })} />} /><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingHorizontal: wide ? 32 : 20, paddingTop: 10, paddingBottom: 30 }}>
    {/* iPad: the request on the left, your price on the right. */}
    <View style={wide ? [column(PAGE - 64), { flexDirection: 'row', gap: 40, alignItems: 'flex-start' }] : undefined}>
    <View style={wide ? { flex: 1 } : undefined}>
    <StatusChip status={j.status} mover /><H size={32} style={{ marginTop: 8 }}>{j.status === 'booked' ? j.customer_name : j.customer_name.split(' ')[0]}, {niceDate(j.move_date)}</H>
    <View style={{ marginTop: 12 }}><Row k="From" v={j.pickup_address} /><Row k="To" v={j.dropoff_address} /><Row k="Wants arrival" v={j.preferred_time} /><Row k="Size" v={n ? `${n} items, ${measure(j.items!, (j.items as any)?.other).pct}% of a 16 ft truck` : j.home_size} /></View>
    {!!j.notes && <View style={{ borderLeftWidth: 2, borderColor: '#D0D0D0', paddingLeft: 12, marginTop: 14 }}><T size={14} bold color={C.mut}>Notes</T><T>{j.notes}</T></View>}
    {n > 0 && <><H size={20} style={{ marginTop: 20 }}>What's moving</H><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>{ITEMS.filter((i) => (j.items![i.id] ?? 0) > 0).map((i) => <View key={i.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.fill, borderRadius: 12, paddingRight: 12 }}><Art name={i.art as ArtName} w={40} h={36} /><T size={15} bold>{j.items![i.id]} {i.name.split(',')[0]}</T></View>)}{(Array.isArray((j.items as any)?.other) ? (j.items as any).other as OtherItem[] : []).map((o, k) => <View key={`o${k}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.fill, borderRadius: 12, paddingHorizontal: 12, minHeight: 36 }}><Icon name="box" color={C.green} size={18} /><T size={15} bold>{o.qty} {o.name}</T><T size={13} color={C.mut}>{o.size}</T></View>)}</View></>}
    {(j.status === 'booked' || (j.status === 'offered' && j.connected)) && <View style={{ marginTop: 22, gap: 10 }}>{j.status === 'booked' ? <><H size={20}>Hired</H><T>{j.customer_name} hired you at {money(j.offer_total ?? 0)}{j.offer_window ? `, arriving ${j.offer_window}` : ''}.</T></> : <><H size={20}>Connected</H><T>{j.customer_name.split(' ')[0]} connected with you. They haven't hired you yet.</T></>}
      <View style={{ flexDirection: 'row', gap: 10 }}><Btn title="Message" style={{ flex: 1 }} onPress={() => router.push({ pathname: '/thread', params: { lead: j.id } })} />{!!j.customer_phone && <Btn kind="soft" title="Call" style={{ flex: 1 }} onPress={() => Linking.openURL(`tel:${j.customer_phone}`)} />}</View>{!!j.customer_phone && <T size={14} color={C.mut}>{j.customer_phone}</T>}</View>}
    {open && !j.connected && <T size={15} color={C.mut} style={{ marginTop: 18 }}>Messaging and calling open when {j.customer_name.split(' ')[0]} connects with you.</T>}
    {!!j.review && <View style={{ marginTop: 24, gap: 10 }}><H size={20}>{j.customer_name.split(' ')[0]}'s review</H><ReviewCard r={j.review} mover="You" />
      {reply === null ? <T bold color={C.green} onPress={() => setReply(j.review!.moverReply)} style={{ paddingVertical: 8 }}>{j.review.moverReply ? 'Edit your reply' : 'Reply publicly'}</T>
        : <><Field label="Your reply" value={reply} onChange={(v) => setReply(v.slice(0, 600))} lines={3} placeholder="Thanks for trusting us with your move!" hint="Shows under the review on your profile. Keep it kind and short." />
          <Btn title={busy ? 'Saving' : 'Post reply'} disabled={busy} onPress={() => act(async () => { await api.reply(j.review!.id, reply.trim()); setReply(null); })} /></>}
    </View>}
    {(j.status === 'declined' || j.status === 'cancelled') && <T color={C.mut} style={{ marginTop: 20 }}>{j.status === 'declined' ? 'You declined this request.' : 'The customer canceled this request.'}</T>}
    </View>
    <View style={wide ? { flex: 1, paddingTop: 44 } : undefined}>
    {open && <View style={{ marginTop: wide ? 0 : 26, gap: 14 }}>
      <H size={22}>{j.status === 'offered' ? 'Your offer' : 'Send your price'}</H>
      {j.status === 'offered' && <T color={C.mut}>The customer has your offer. You can change it until they hire you.</T>}
      <Segments options={['Hourly', 'Fixed price'] as const} value={kind} onChange={setKind} />
      {kind === 'Hourly' ? <><Field label="Hourly rate" value={rate} onChange={(v) => setRate(v.replace(/[^\d.]/g, ''))} keyboard="decimal-pad" placeholder="128" />
        <View style={{ flexDirection: 'row', alignItems: 'center' }}><View style={{ flex: 1 }}><T bold>Estimated hours</T><T size={14} color={C.mut}>{n ? 'Starts from the size of their list' : 'Your best guess'}</T></View><Round icon="minus" label="Fewer hours" onPress={() => setHours(Math.max(1, hours - 0.5))} /><T bold style={{ width: 56, textAlign: 'center' }}>{hours} hr</T><Round icon="plus" label="More hours" onPress={() => setHours(Math.min(16, hours + 0.5))} /></View></>
        : <Field label="Total price" value={total} onChange={(v) => setTotal(v.replace(/[^\d.]/g, ''))} keyboard="decimal-pad" placeholder="620" />}
      <T bold>Arrival window</T><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{[...new Set([...(j.preferred_time ? [j.preferred_time] : []), ...WINDOWS])].map((w) => <Pressable key={w} accessibilityRole="button" accessibilityState={{ selected: w === win }} onPress={() => setWin(w)} style={{ height: 44, paddingHorizontal: 14, borderRadius: 12, justifyContent: 'center', backgroundColor: w === win ? C.ink : C.fill }}><T size={15} bold color={w === win ? '#fff' : C.ink}>{w}</T></Pressable>)}</View>
      <Field label="Note to the customer" value={msg} onChange={setMsg} lines={3} placeholder="Stairs are included. We bring blankets and straps." />
      <ErrorLine text={err} />
    </View>}
    </View>
    </View>
  </ScrollView>
    {open && <Dock><View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}><Btn kind="soft" title="Decline" style={{ flex: 1 }} disabled={busy} onPress={decline} /><Btn title={ok ? `${j.status === 'offered' ? 'Update' : 'Send'} ${money(t)}` : 'Send offer'} style={{ flex: 2 }} disabled={!ok || busy} onPress={send} /></View></Dock>}
  </KeyboardAvoidingView>;
}
