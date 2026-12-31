import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getSession } from '../lib/api';
import { shortDate } from '../lib/load';
import { api, truckFor, useLive } from '../lib/live';
import { LETTERING, lum } from '../lib/movers';
import { viewingChat } from '../lib/push';
import { unreadChanged } from '../lib/badge';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { safetyMenu } from '../lib/report';
import { back, Empty, H, Round, T } from './kit';
import { C } from './theme';
import { useLayout } from '../lib/layout';

const QUICK = ['32 inches at the turn', 'Park in the alley', "I'll text the gate code"];
type Bubble = { id: string; mine: boolean; text: string; state?: 'sending' | 'failed' | 'sent' | 'delivered' | 'read' };
const LABEL = { sending: 'Sending…', sent: 'Sent', delivered: 'Delivered', read: 'Read' } as const;
// Chat for a request. Opens as its own screen, or on iPad as the right-hand pane of Messages (`pane`):
// there it has no back button and leaves room for the tab bar (`bottomGap`).
export function ThreadView({ lead, pane = false, bottomGap = 0 }: { lead?: string; pane?: boolean; bottomGap?: number }) {
  const { wide } = useLayout();
  const live = useLive(() => api.thread(lead!), 6000, !!lead, lead ? `thread.${lead}` : undefined), role = getSession()?.role ?? 'customer';
  // Opening the chat marks it read on the server; recount the Messages badge right away, and again
  // whenever a new message from the other side arrives while it's open.
  const incoming = live.data ? live.data.messages.filter((x) => x.sender_type !== role).length : -1;
  useEffect(() => { if (incoming >= 0) unreadChanged(); }, [incoming]);
  // While this chat is open, a push for a new message in it isn't shown as a banner.
  useEffect(() => { if (!lead) return; viewingChat(lead); return () => viewingChat(null); }, [lead]);
  const insets = useSafeAreaInsets(), top = pane ? 4 : insets.top, bottom = pane ? bottomGap : insets.bottom, [text, setText] = useState(''), [pending, setPending] = useState<Bubble[]>([]), list = useRef<ScrollViewInstance>(null);
  const [hiring, setHiring] = useState(false), [hireErr, setHireErr] = useState('');
  if (lead && !live.data) return live.error ? <Empty title="Can't open this chat" text={live.error} action="Go back" onPress={back} />
    : <View style={{ flex: 1, backgroundColor: '#fff', paddingTop: top + 8, paddingHorizontal: 14 }}>{!pane && <Round icon="back" label="Back" onPress={back} />}<ActivityIndicator color={C.green} style={{ marginTop: 40 }} accessibilityLabel="Opening the conversation" /></View>;
  if (!lead) return <Empty title="Chat opens when you connect" text="Until then, your number stays private." action="Go back" onPress={back} />;
  const t = live.data?.lead, title = role === 'mover' ? t!.customerName : t!.moverName;
  const sub = t!.moveDate ? shortDate(t!.moveDate) : '';
  // The chat wears the mover's truck: its paint on the header and on your own bubbles, the company
  // name in its lettering. A mover who hasn't customized gets the same default paint as their card.
  const truck = truckFor({ ...t!, id: t!.id ?? lead, listingId: t!.listingId ?? null, truckColor: t!.truckColor ?? '', truckFont: t!.truckFont ?? '', truckLine1: t!.truckLine1 ?? '', truckLine2: t!.truckLine2 ?? '', moverLogo: t!.moverLogo ?? '' });
  const color = truck.color, onColor = truck.onColor, pale = lum(color) > 0.85;
  const style = LETTERING.find((x) => x.key === truck.letterKey), branded = role === 'customer' && !!style;
  const shown = branded && style!.caps ? title.toUpperCase() : title;
  const closed = !!lead && (!!live.data?.closed || t?.status === 'cancelled' || t?.status === 'declined');
  // Chat opens once the customer pays to connect with the mover.
  const locked = !closed && !!t?.locked;
  // Once connected, the customer can hire the mover right from the chat, the same free step as on the request.
  const canHire = role === 'customer' && !closed && !locked && t?.status === 'offered';
  const hire = () => {
    const run = async () => { setHiring(true); setHireErr(''); try { await api.hire(lead!); await live.reload(); router.push({ pathname: '/booked', params: { lead: lead! } }); } catch (e: any) { setHireErr(e.message); } setHiring(false); };
    Alert.alert(`Hire ${t!.moverName}?`, "You're accepting their price. You'll pay them directly.", [{ text: 'Not yet', style: 'cancel' }, { text: 'Hire', onPress: run }]);
  };
  const bubbles: Bubble[] = [...live.data!.messages.map((x) => ({ id: x.id, mine: x.sender_type === role, text: x.body, state: x.status })), ...pending];
  // Your message shows at once as Sending. If it fails it stays, marked Not delivered, until you
  // tap it to try again; it never disappears or gets sent twice.
  const deliver = async (temp: Bubble) => {
    setPending((p) => p.map((x) => (x.id === temp.id ? { ...x, state: 'sending' } : x)));
    try { await api.say(lead!, temp.text); await live.reload(); setPending((p) => p.filter((x) => x.id !== temp.id)); }
    catch { setPending((p) => p.map((x) => (x.id === temp.id ? { ...x, state: 'failed' } : x))); live.reload(); }
  };
  const send = async (raw: string) => {
    const body = raw.trim(); if (!body || closed || locked || !lead) return; setText('');
    const temp: Bubble = { id: `p${Date.now()}`, mine: true, text: body, state: 'sending' }; setPending((p) => [...p, temp]);
    deliver(temp);
  };
  // Only the newest of your messages shows its status, the way Messages does. Failed ones always do.
  const lastMine = [...bubbles].reverse().find((x) => x.mine && x.state !== 'failed')?.id;
  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: '#fff' }}>
    <View style={{ backgroundColor: color, paddingTop: top + 8, paddingBottom: 12, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>{!pane && <Round icon="back" label="Back" bg={pale ? C.fill : '#fff'} onPress={back} />}<View style={{ flex: 1, paddingLeft: pane ? 6 : 0 }}><H color={onColor} numberOfLines={1} style={branded ? { fontFamily: style!.font, fontSize: 24, lineHeight: style!.key === 'script' ? 34 : 28, paddingRight: style!.key === 'script' ? 6 : 0 } : undefined}>{shown}</H>{!!sub && <T size={15} color={onColor}>{sub}</T>}</View>{!!lead && <Round icon="more" label="Report" bg="#fff" onPress={() => safetyMenu({ kind: role === 'mover' ? 'customer' : 'mover', targetId: lead, name: title })} />}</View>
    <ScrollView ref={list} style={{ flex: 1 }} onContentSizeChange={() => list.current?.scrollToEnd({ animated: true })} contentContainerStyle={{ padding: 16, gap: 8 }}>{bubbles.map((x) => <View key={x.id} style={{ alignSelf: x.mine ? 'flex-end' : 'flex-start', maxWidth: wide ? 520 : '78%', alignItems: x.mine ? 'flex-end' : 'flex-start', gap: 3 }}><View style={{ backgroundColor: x.mine ? color : C.fill, opacity: x.state === 'sending' ? 0.7 : 1, borderWidth: x.mine && pale ? 1 : 0, borderColor: '#D6D6D6', borderRadius: 20, borderBottomRightRadius: x.mine ? 6 : 20, borderBottomLeftRadius: x.mine ? 20 : 6, paddingVertical: 11, paddingHorizontal: 15 }}><T color={x.mine ? onColor : C.ink}>{x.text}</T></View>
      {x.state === 'failed' ? <Pressable accessibilityRole="button" accessibilityLabel="Not delivered. Tap to try again" onPress={() => deliver(x)} hitSlop={8}><T size={12} bold color={C.red}>Not delivered · Tap to try again</T></Pressable>
        : x.id === lastMine && x.state && !!lead ? <T size={12} color={C.mut}>{LABEL[x.state]}</T> : null}</View>)}</ScrollView>
    {closed && <View accessibilityLiveRegion="polite" style={{ marginHorizontal: 16, marginBottom: 10, padding: 14, borderRadius: 16, backgroundColor: C.fill, gap: 8 }}>
      <T bold>Move cancelled</T>
      <T size={15} color={C.mut}>This conversation is closed because the move was cancelled. Your messages stay here.{role === 'customer' ? ' To move with them again, send a new request; chat opens again once you connect.' : ''}</T>
      {role === 'customer' && !!t?.listingId && <Pressable accessibilityRole="button" onPress={() => router.push(`/mover/${t!.listingId}`)} style={{ height: 44, justifyContent: 'center' }}><T bold color={C.green}>Request another move with {t!.moverName}</T></Pressable>}
    </View>}
    {locked && <View accessibilityLiveRegion="polite" style={{ marginHorizontal: 16, marginBottom: 10, padding: 14, borderRadius: 16, backgroundColor: C.fill, gap: 8 }}>
      <T size={15} color={C.mut}>{role === 'customer' ? `Connect with ${t!.moverName} to message and call them.` : `Messaging opens when ${t!.customerName.split(' ')[0]} connects with you.`}</T>
      {role === 'customer' && <Pressable accessibilityRole="button" onPress={() => router.push(`/request/${lead}`)} style={{ height: 44, justifyContent: 'center' }}><T bold color={C.green}>Connect with {t!.moverName}</T></Pressable>}
    </View>}
    {canHire && <View style={{ marginHorizontal: 16, marginBottom: 10, paddingVertical: 10, paddingLeft: 14, paddingRight: 10, borderRadius: 16, backgroundColor: C.fill, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <View style={{ flex: 1 }}><T size={15} bold>Ready to hire {t!.moverName}?</T><T size={13} color={hireErr ? C.red : C.mut}>{hireErr || 'Free. You pay them directly.'}</T></View>
      <Pressable accessibilityRole="button" accessibilityLabel={`Hire ${t!.moverName}`} disabled={hiring} onPress={hire} style={{ height: 44, minWidth: 76, paddingHorizontal: 18, borderRadius: 99, backgroundColor: C.green, opacity: hiring ? 0.6 : 1, alignItems: 'center', justifyContent: 'center' }}>{hiring ? <ActivityIndicator color="#fff" /> : <T bold color="#fff">Hire</T>}</Pressable>
    </View>}
    {role === 'customer' && !closed && !locked && <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingBottom: 10 }}>{QUICK.map((q) => <Pressable key={q} accessibilityRole="button" onPress={() => send(q)} style={{ height: 44, borderRadius: 99, borderWidth: 1, borderColor: '#D0D0D0', paddingHorizontal: 16, justifyContent: 'center' }}><T size={15} bold>{q}</T></Pressable>)}</ScrollView>}
    {!closed && !locked && <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingBottom: Math.max(12, bottom) }}><TextInput accessibilityLabel="Message" value={text} onChangeText={setText} onSubmitEditing={() => send(text)} placeholder="Message" placeholderTextColor={C.mut} returnKeyType="send" style={{ flex: 1, height: 48, borderRadius: 99, borderWidth: 1, borderColor: '#D0D0D0', paddingHorizontal: 18, fontSize: 16, color: C.ink }} /><Round icon="send" label="Send" size={48} bg={C.green} color="#fff" onPress={() => send(text)} /></View>}
    {(closed || locked) && <View style={{ height: Math.max(12, bottom) }} />}
  </KeyboardAvoidingView>;
}
