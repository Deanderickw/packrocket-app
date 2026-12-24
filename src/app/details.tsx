import { enablePush } from '../lib/push';
import { formatPhone, toE164 } from '../lib/phone';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../lib/auth';
import { call, getSession } from '../lib/api';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View, type ScrollViewInstance } from 'react-native';
import { measure, upcomingDays } from '../lib/load';
import { ErrorLine } from '../ui/form';
import { useStore } from '../lib/store';
import { back, Btn, Dock, H, T, Top, Truck, tap } from '../ui/kit';
import { C } from '../ui/theme';

const WINDOWS = ['8 to 10 AM', '10 to noon', '1 to 3 PM'];
// One end of the move: street, then city, state and ZIP on one line.
const ST = /^[A-Za-z]{2}$/;
const placeOk = (street: string, city?: string, state?: string) => !!street.trim() && !!city?.trim() && ST.test(state?.trim() ?? '');
const fullAddress = (street: string, city = '', state = '', zip = '') => [street.trim(), city.trim(), [state.trim().toUpperCase(), zip.trim()].filter(Boolean).join(' ')].filter(Boolean).join(', ');
// A missing required answer gets a red outline and a line saying what to add.
const Err = ({ text }: { text?: string }) => text ? <T size={14} color={C.red} accessibilityLiveRegion="polite">{text}</T> : null;
const Label = ({ text, optional }: { text: string; optional?: boolean }) => <T size={15} bold>{text}{optional && <T size={14} color={C.mut}> (optional)</T>}</T>;
const Small = ({ label, value, onChange, placeholder, w, caps, num, max, error }: { label: string; value: string; onChange: (s: string) => void; placeholder: string; w?: number; caps?: boolean; num?: boolean; max?: number; error?: string }) => <View style={{ gap: 5, width: w, flex: w ? undefined : 1 }}><Label text={label} optional={num} /><TextInput accessibilityLabel={label} accessibilityHint={error} value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={C.faint} autoCapitalize={caps ? 'characters' : 'words'} keyboardType={num ? 'number-pad' : 'default'} maxLength={max} autoCorrect={false} style={{ fontSize: 16, color: C.ink, borderWidth: error ? 1.5 : 1, borderColor: error ? C.red : C.border, borderRadius: 14, paddingHorizontal: 14, height: 50 }} /></View>;
const Field = ({ label, value, onChange, placeholder, lines, phone, error, optional }: { label: string; value: string; onChange: (s: string) => void; placeholder?: string; lines?: number; phone?: boolean; error?: string; optional?: boolean }) => <View style={{ gap: 5 }}><Label text={label} optional={optional} /><TextInput accessibilityLabel={label} accessibilityHint={error} value={value} onChangeText={phone ? (v) => onChange(formatPhone(v, value)) : onChange} keyboardType={phone ? 'phone-pad' : undefined} autoComplete={phone ? 'tel' : undefined} textContentType={phone ? 'telephoneNumber' : undefined} maxLength={phone ? 14 : undefined} placeholder={placeholder ?? (phone ? '(251) 123-4567' : undefined)} placeholderTextColor="#6F7F76" multiline={!!lines} style={{ fontSize: 16, color: C.ink, borderWidth: error ? 1.5 : 1, borderColor: error ? C.red : '#BCCBC2', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, minHeight: lines ? lines * 24 + 24 : 48, textAlignVertical: 'top' }} /><Err text={error} /></View>;
export default function Details() {
  const { mover } = useLocalSearchParams<{ mover?: string }>(), { move, edit, mover: find, send, demo, search, clearMove } = useStore(), m = find(mover), L = measure(move.items), days = useMemo(() => upcomingDays(45), []);
  const { session } = useAuth(), [busy, setBusy] = useState(false), [err, setErr] = useState(''), name = move.name || (session?.role === 'customer' ? session.name : '') || '', phone = move.phone ?? '';
  // Leaving this screen with a pickup city and state looks for movers there.
  const pickup = placeOk('x', move.fromCity, move.fromState) ? `${(move.fromCity ?? '').trim()}, ${(move.fromState ?? '').trim().toUpperCase()}` : '', latest = useRef(pickup);
  latest.current = pickup;
  useEffect(() => () => { if (latest.current && !demo) search(latest.current); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Days this mover can't take (marked off, or their crews are full) can't be picked.
  const [closed, setClosed] = useState<string[]>([]);
  useEffect(() => { if (!m || demo) return; call<{ closed: string[] }>(`/api/movers/${encodeURIComponent(m.id)}/closed-days`).then((r) => setClosed(r.closed ?? [])).catch(() => {}); }, [m?.id, demo]); // eslint-disable-line react-hooks/exhaustive-deps
  // Coming back from the truck with items in it clears the empty-truck message.
  useEffect(() => { if (L.count > 0) setErr((e) => (e.startsWith('Your truck is empty') ? '' : e)); }, [L.count]);
  const startOver = () => Alert.alert('Clear your move details?', 'This clears your date, addresses and notes. Your item list stays.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Clear', style: 'destructive', onPress: () => { latest.current = ''; const items = move.items; clearMove(); edit({ items }); } },
  ]);
  const [tried, setTried] = useState(false), scroll = useRef<ScrollViewInstance>(null), at = useRef<Record<string, number>>({}), sect = useRef(0) as React.MutableRefObject<number> & { current2?: number };
  const need = useMemo(() => {
    const e: Record<string, string> = {};
    if (!demo && name.trim().length < 2) e.name = 'Add your first and last name.';
    if (!demo && phone.replace(/\D/g, '').length < 10) e.phone = 'Add a 10-digit phone number.';
    if (!move.from.trim()) e.from = 'Add the street address you\'re moving from.';
    if (!move.fromCity?.trim() || !ST.test(move.fromState?.trim() ?? '')) e.fromPlace = !move.fromCity?.trim() ? 'Add the city you\'re moving from.' : 'Add the 2-letter state, like AL.';
    if (!move.to.trim()) e.to = 'Add the street address you\'re moving to.';
    if (!move.toCity?.trim() || !ST.test(move.toState?.trim() ?? '')) e.toPlace = !move.toCity?.trim() ? 'Add the city you\'re moving to.' : 'Add the 2-letter state, like FL.';
    if (!move.date) e.date = 'Pick a day for your move.';
    else if (closed.includes(move.date)) e.date = `${m?.name ?? 'This mover'} isn't available that day. Pick another.`;
    if (L.count === 0) e.items = 'Your truck is empty. Add items to continue.';
    return e;
  }, [demo, name, phone, move.from, move.fromCity, move.fromState, move.to, move.toCity, move.toState, move.date, L.count, closed]);
  const show = (k: string) => (tried ? need[k] : undefined), missing = Object.keys(need);
  // Tapping Send with something missing points at it instead of doing nothing.
  const check = () => {
    if (!missing.length) return true;
    setTried(true); tap();
    const first = missing[0], y = at.current[first];
    if (y !== undefined) scroll.current?.scrollTo({ y: Math.max(0, y - 90), animated: true });
    return false;
  };
  const ok = placeOk(move.from, move.fromCity, move.fromState) && placeOk(move.to, move.toCity, move.toState) && !!move.date && L.count > 0 && (demo || (name.trim().length > 1 && phone.replace(/\D/g, '').length >= 10));
  // A real request goes to the mover through the PackRocket server.
  const sendReal = async () => {
    if (!m) return;
    // Never send a request with an empty truck, even straight after signing in.
    if (measure(move.items).count === 0) { setTried(true); setErr('Your truck is empty. Add items to continue.'); return; }
    setBusy(true); setErr('');
    try {
      const where = (a: string, n: string) => [a.trim(), n.trim()].filter(Boolean).join(' (') + (n.trim() ? ')' : '');
      const fromAddr = fullAddress(move.from, move.fromCity, move.fromState, move.fromZip), toAddr = fullAddress(move.to, move.toCity, move.toState, move.toZip);
      const j = await call('/api/leads', { body: { moverId: m.id, customerName: name.trim(), customerPhone: toE164(phone) || phone.trim(), customerEmail: getSession()?.email, moveDate: move.date, preferredTime: move.window, pickupAddress: where(fromAddr, move.fromNote), dropoffAddress: where(toAddr, move.toNote), homeSize: `${L.count} items, ${L.pct}% of a 16 ft truck`, notes: move.note.trim() || undefined, items: move.items } });
      router.dismissTo('/');
      if (j.leadId) router.push(`/request/${j.leadId}`); else router.push('/moves');
      enablePush(true); // iOS asks once, so they hear when the mover answers
    } catch (e: any) { setErr(e.message); }
    setBusy(false);
  };
  // Guests plan freely. Sending asks them to sign in, then carries on by itself.
  const waiting = useRef(false);
  useEffect(() => { if (waiting.current && session) { waiting.current = false; sendReal(); } }, [session]); // eslint-disable-line react-hooks/exhaustive-deps
    const ask = async () => { if (session) return sendReal(); waiting.current = true; router.push({ pathname: '/auth', params: { why: 'send' } }); };
  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: '#fff' }}><ScrollView ref={scroll} keyboardDismissMode="interactive" keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 28 }}><Top />
    <View style={{ padding: 20, paddingTop: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}><View style={{ flex: 1 }}>{m && <T size={14} color={C.mut}>Sending to</T>}<H size={32}>{m ? m.name : 'Your move'}</H>{m && !!m.city && <T size={14} color={C.mut}>{m.city}</T>}</View>{m && <Truck m={m} w={104} />}</View>
    {(tried && missing.length > 0) && <View accessibilityLiveRegion="polite" style={{ marginHorizontal: 20, marginBottom: 12, paddingLeft: 12, borderLeftWidth: 3, borderColor: C.red }}><T bold>{missing.length === 1 ? '1 thing is missing' : `${missing.length} things are missing`}</T><T size={14} color={C.mut}>They're marked in red below. Everything you entered is kept.</T></View>}
    <View onLayout={(e) => { sect.current = e.nativeEvent.layout.y; }} style={{ paddingHorizontal: 20, gap: 14 }}>{!demo && <><View onLayout={(e) => { at.current.name = sect.current + e.nativeEvent.layout.y; }}><Field label="Your name" value={name} onChange={(v) => edit({ name: v })} placeholder="First and last name" error={show('name')} /></View><View onLayout={(e) => { at.current.phone = sect.current + e.nativeEvent.layout.y; }}><Field label="Phone" value={phone} onChange={(v) => edit({ phone: v })} phone error={show('phone')} /></View><T size={14} color={C.mut} style={{ marginTop: -6 }}>The mover sees your number only after you book them.</T></>}<View onLayout={(e) => { at.current.from = sect.current + e.nativeEvent.layout.y; }}><Field label="Moving from" value={move.from} onChange={(from) => edit({ from })} placeholder="Street address" error={show('from')} /></View>
      <View onLayout={(e) => { at.current.fromPlace = sect.current + e.nativeEvent.layout.y; }} style={{ gap: 5 }}><View style={{ flexDirection: 'row', gap: 10 }}><Small label="City" value={move.fromCity ?? ''} onChange={(fromCity) => edit({ fromCity })} placeholder="City" error={show('fromPlace') && !move.fromCity?.trim() ? show('fromPlace') : undefined} /><Small label="State" value={move.fromState ?? ''} onChange={(v) => edit({ fromState: v.replace(/[^A-Za-z]/g, '').toUpperCase() })} placeholder="AL" w={72} caps max={2} error={show('fromPlace') && !ST.test(move.fromState?.trim() ?? '') ? show('fromPlace') : undefined} /><Small label="ZIP" value={move.fromZip ?? ''} onChange={(v) => edit({ fromZip: v.replace(/\D/g, '') })} placeholder="36567" w={92} num max={5} /></View><Err text={show('fromPlace')} /></View>
      <Field label="Floor, stairs or elevator" value={move.fromNote} onChange={(fromNote) => edit({ fromNote })} placeholder="Third floor, no elevator" optional />
      <View onLayout={(e) => { at.current.to = sect.current + e.nativeEvent.layout.y; }}><Field label="Moving to" value={move.to} onChange={(to) => edit({ to })} placeholder="Street address" error={show('to')} /></View>
      <View onLayout={(e) => { at.current.toPlace = sect.current + e.nativeEvent.layout.y; }} style={{ gap: 5 }}><View style={{ flexDirection: 'row', gap: 10 }}><Small label="City" value={move.toCity ?? ''} onChange={(toCity) => edit({ toCity })} placeholder="City" error={show('toPlace') && !move.toCity?.trim() ? show('toPlace') : undefined} /><Small label="State" value={move.toState ?? ''} onChange={(v) => edit({ toState: v.replace(/[^A-Za-z]/g, '').toUpperCase() })} placeholder="FL" w={72} caps max={2} error={show('toPlace') && !ST.test(move.toState?.trim() ?? '') ? show('toPlace') : undefined} /><Small label="ZIP" value={move.toZip ?? ''} onChange={(v) => edit({ toZip: v.replace(/\D/g, '') })} placeholder="32501" w={92} num max={5} /></View><Err text={show('toPlace')} /></View>
      <Field label="Floor, stairs or elevator there" value={move.toNote} onChange={(toNote) => edit({ toNote })} placeholder="Ground floor" optional /></View>
    <View onLayout={(e) => { at.current.date = e.nativeEvent.layout.y; }} style={{ padding: 20, paddingBottom: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><View><H>Which day?</H><Err text={show('date')} /></View>{!!move.date && <Pressable accessibilityRole="button" accessibilityLabel="Clear the move date" onPress={() => { tap(); edit({ date: '' }); }} hitSlop={10} style={{ height: 36, justifyContent: 'center' }}><T bold color={C.green}>Clear date</T></Pressable>}</View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentOffset={{ x: Math.max(0, days.indexOf(move.date) - 2) * 70, y: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>{days.map((d) => { const on = d === move.date, [y, mo, n] = d.split('-').map(Number), t = new Date(y, mo - 1, n); return <Pressable key={d} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={t.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} disabled={closed.includes(d)} onPress={() => { tap(); edit({ date: d }); }} style={{ width: 62, height: 84, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.ink : C.fill, opacity: closed.includes(d) && !on ? 0.35 : 1 }}><T size={14} color={on ? '#fff' : C.ink}>{t.toLocaleDateString('en-US', { weekday: 'short' })}</T><H size={25} color={on ? '#fff' : C.ink}>{n}</H><T size={13} color={on ? '#fff' : C.mut}>{t.toLocaleDateString('en-US', { month: 'short' })}</T></Pressable>; })}</ScrollView>
    <View onLayout={(e) => { (sect as any).current2 = e.nativeEvent.layout.y; }} style={{ padding: 20, gap: 10 }}><H>Arrival window</H><View style={{ flexDirection: 'row', gap: 8 }}>{WINDOWS.map((w) => { const on = w === move.window; return <Pressable key={w} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => { tap(); edit({ window: w }); }} style={{ flex: 1, height: 50, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.ink : C.fill }}><T size={15} bold color={on ? '#fff' : C.ink}>{w}</T></Pressable>; })}</View>
      <View onLayout={(e) => { at.current.items = ((sect as any).current2 ?? 0) + e.nativeEvent.layout.y; }} style={{ gap: 5, marginTop: 12 }}><Pressable accessibilityRole="button" accessibilityHint={show('items')} onPress={() => router.push('/edit-items')} style={{ borderWidth: show('items') ? 1.5 : 1, borderColor: show('items') ? C.red : '#BCCBC2', borderRadius: 16, padding: 16, flexDirection: 'row', justifyContent: 'space-between' }}><T bold>{L.count ? `${L.count} items, ${L.pct}% of a 16 ft truck` : 'No items yet'}</T><T bold color={C.green}>{L.count ? 'Edit' : 'Add items'}</T></Pressable><Err text={show('items')} /></View>
      <Field optional label="Anything they should know?" lines={3} value={move.note} onChange={(note) => edit({ note })} placeholder="Parking, pets, the heavy thing in the closet" />
      {!m && <Pressable accessibilityRole="button" onPress={startOver} style={{ height: 44, justifyContent: 'center', alignSelf: 'flex-start' }}><T bold color={C.red}>Clear move details</T></Pressable>}</View>
  </ScrollView><Dock>{m ? <><ErrorLine text={err} /><Btn title={busy ? 'Sending' : 'Send request'} disabled={busy} onPress={() => { if (!check()) return; if (!demo) return ask(); send(m.id); router.dismissTo('/'); router.push('/offer'); }} /><T size={14} color={C.mut} style={{ textAlign: 'center', marginTop: 8 }}>{ok ? (session || demo ? 'Free to ask. You only pay once you book.' : "Free to ask. You'll sign in next, and everything here comes with you.") : !move.date ? 'Pick a day for your move.' : demo ? 'Add both addresses with city and state, and at least one item.' : 'Add your name, phone, both addresses with city and state, and at least one item.'}</T></> : <Btn title="Done" onPress={back} />}</Dock></KeyboardAvoidingView>;
}
