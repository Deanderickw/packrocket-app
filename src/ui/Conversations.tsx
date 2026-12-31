import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActionSheetIOS, Alert, Animated, PanResponder, Platform, Pressable, View } from 'react-native';
import { unreadChanged } from '../lib/badge';
import { more, truckFor, useLive, type Convo } from '../lib/live';
import { shortDate } from '../lib/load';
import { T, Truck } from './kit';
import { C } from './theme';

const ACTION = 84; // width of each swipe button

// Asks before archiving or removing. Removing only takes it off your own list.
function confirm(title: string, text: string, yes: string, destructive: boolean, run: () => void) {
  if (Platform.OS === 'web') { if (globalThis.confirm?.(`${title}\n\n${text}`) ?? true) run(); return; }
  Alert.alert(title, text, [{ text: 'Cancel', style: 'cancel' }, { text: yes, style: destructive ? 'destructive' : 'default', onPress: run }]);
}

const when = (iso?: string) => {
  if (!iso) return '';
  const d = new Date(iso), now = new Date();
  if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

// One conversation row. Swipe left for Archive and Delete; long-press for the same choices.
function Row({ c, role, archivedView, act, onOpen, on }: { c: Convo; role: 'customer' | 'mover'; archivedView: boolean; act: (c: Convo, a: 'archive' | 'unarchive' | 'remove') => void; onOpen?: (id: string) => void; on?: boolean }) {
  const x = useRef(new Animated.Value(0)).current, open = useRef(false), swiped = useRef(0);
  const shut = () => { open.current = false; Animated.spring(x, { toValue: 0, useNativeDriver: true, bounciness: 0 }).start(); };
  const pan = useRef(PanResponder.create({
    // Claim a clearly sideways drag before the row's tap does; vertical drags still scroll the list.
    onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
    onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (_, g) => x.setValue(Math.min(0, Math.max(-ACTION * 2 - 20, g.dx + (open.current ? -ACTION * 2 : 0)))),
    onPanResponderRelease: (_, g) => {
      swiped.current = Date.now(); // a drag that ends isn't also a tap
      const to = g.dx + (open.current ? -ACTION * 2 : 0) < -ACTION ? -ACTION * 2 : 0;
      open.current = to !== 0; Animated.spring(x, { toValue: to, useNativeDriver: true, bounciness: 0 }).start();
    },
    onPanResponderTerminate: shut,
  })).current;
  const first = archivedView ? { label: 'Unarchive', a: 'unarchive' as const } : { label: 'Archive', a: 'archive' as const };
  const menu = () => {
    const opts = [first.label, 'Delete', 'Cancel'];
    const pick = (i: number) => { if (i === 0) act(c, first.a); if (i === 1) act(c, 'remove'); };
    if (Platform.OS === 'ios') ActionSheetIOS.showActionSheetWithOptions({ options: opts, destructiveButtonIndex: 1, cancelButtonIndex: 2, title: c.name }, pick);
    else Alert.alert(c.name, undefined, [{ text: first.label, onPress: () => pick(0) }, { text: 'Delete', style: 'destructive', onPress: () => pick(1) }, { text: 'Cancel', style: 'cancel' }]);
  };
  const truck = role === 'customer' ? truckFor({ ...c, moverName: c.name }) : null;
  const preview = c.lastMessage ? `${c.lastMessage.senderType === role ? 'You: ' : ''}${c.lastMessage.body}` : 'Say hi';
  return <View style={{ overflow: 'hidden', borderBottomWidth: 1, borderColor: C.line }}>
    <View style={{ position: 'absolute', right: 0, top: 0, bottom: 0, flexDirection: 'row' }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${first.label} ${c.name}`} onPress={() => { shut(); act(c, first.a); }} style={{ width: ACTION, backgroundColor: '#5F6368', alignItems: 'center', justifyContent: 'center' }}><T bold size={14} color="#fff">{first.label}</T></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`Delete ${c.name}`} onPress={() => { shut(); act(c, 'remove'); }} style={{ width: ACTION, backgroundColor: C.red, alignItems: 'center', justifyContent: 'center' }}><T bold size={14} color="#fff">Delete</T></Pressable>
    </View>
    <Animated.View {...pan.panHandlers} style={{ transform: [{ translateX: x }], backgroundColor: on ? '#EEF6F1' : '#fff' }}>
      <Pressable accessibilityRole="button" accessibilityHint="Swipe left or long-press to archive or delete" accessibilityLabel={`${c.name}${c.unreadCount ? `, ${c.unreadCount} unread` : ''}`} onPress={() => { if (Date.now() - swiped.current < 400) return; if (open.current) return shut(); if (onOpen) return onOpen(c.id); router.push({ pathname: '/thread', params: { lead: c.id } }); }} onLongPress={menu} style={{ flexDirection: 'row', gap: 14, alignItems: 'center', paddingVertical: 14 }}>
        {truck ? <View style={{ width: 74, height: 58, borderRadius: 14, backgroundColor: truck.tint, alignItems: 'center', justifyContent: 'center' }}><Truck m={truck} w={66} /></View>
          : <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: C.fill, alignItems: 'center', justifyContent: 'center' }}><T bold size={18} color={C.green}>{(c.name || '?').trim().charAt(0).toUpperCase()}</T></View>}
        <View style={{ flex: 1, gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><T bold numberOfLines={1} style={{ flex: 1 }}>{c.name}</T><T size={13} color={C.mut}>{when(c.lastMessage?.createdAt)}</T></View>
          <T size={15} color={c.unreadCount ? C.ink : C.mut} bold={c.unreadCount > 0} numberOfLines={2}>{preview}</T>
          <T size={13} color={c.closed ? C.red : C.mut}>{c.closed ? 'Move cancelled' : c.moveDate ? `Move ${shortDate(c.moveDate)}` : ''}</T>
        </View>
        {c.unreadCount > 0 && <View style={{ minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, backgroundColor: C.green, alignItems: 'center', justifyContent: 'center' }}><T size={13} bold color="#fff">{c.unreadCount}</T></View>}
      </Pressable>
    </Animated.View>
  </View>;
}

// The Messages list for either side. Keeps the last list per account, so it never flashes empty.
// With `onOpen` (iPad's side-by-side Messages) a tap opens the chat beside the list instead of on a new screen,
// the open one is highlighted, and the newest opens by itself when none is picked yet.
export function Conversations({ role, archived = false, on = true, onOpen, selected }: { role: 'customer' | 'mover'; archived?: boolean; on?: boolean; onOpen?: (id: string) => void; selected?: string }) {
  const live = useLive(more.threads, 15000, on, 'threads'), [gone, setGone] = useState<string[]>([]), [err, setErr] = useState('');
  const all = (live.data ?? []).filter((c) => !gone.includes(c.id));
  const rows = all.filter((c) => c.archived === archived), archivedCount = all.filter((c) => c.archived).length;
  const act = (c: Convo, a: 'archive' | 'unarchive' | 'remove') => {
    const go = async () => {
      setErr(''); setGone((g) => [...g, c.id]); // hide at once; the list refreshes after
      try { await more.threadState(c.id, a); unreadChanged(); await live.reload(); } catch (e: any) { setErr(e.message); }
      setGone((g) => g.filter((x) => x !== c.id));
    };
    if (a === 'unarchive') return go();
    if (a === 'archive') return confirm('Archive this conversation?', 'It moves to Archived. You can bring it back any time.', 'Archive', false, go);
    confirm('Delete this conversation?', `It comes off your list. ${role === 'customer' ? 'The mover' : 'The customer'} keeps their copy, and PackRocket keeps a record.`, 'Delete', true, go);
  };
  const firstId = rows[0]?.id;
  useEffect(() => { if (onOpen && firstId && (!selected || !rows.some((c) => c.id === selected))) onOpen(firstId); }, [firstId, selected, rows.length]); // eslint-disable-line react-hooks/exhaustive-deps
  return <View>
    {!!err && <T color={C.red} style={{ marginTop: 10 }}>{err}</T>}
    {rows.map((c) => <Row key={c.id} c={c} role={role} archivedView={archived} act={act} onOpen={onOpen} on={!!onOpen && c.id === selected} />)}
    {live.data && rows.length === 0 && <T color={C.mut} style={{ marginTop: 18 }}>{archived ? 'Nothing archived.' : role === 'customer' ? 'No conversations yet.' : 'No conversations yet.'}</T>}
    {!archived && archivedCount > 0 && <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/archived' })} style={{ height: 52, justifyContent: 'center' }}><T bold color={C.green}>Archived ({archivedCount})</T></Pressable>}
  </View>;
}
