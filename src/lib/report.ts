import { ActionSheetIOS, Alert, Platform } from 'react-native';
import { call } from './api';

export type ReportKind = 'mover' | 'message' | 'review' | 'customer';
const REASONS = ['Fake or misleading', 'Rude, unsafe or threatening', 'Spam or scam', 'Something else'];

// Lets anyone report a mover, a customer or a message. PackRocket reads every report.
function pick(title: string, options: string[], onPick: (i: number) => void, destructive?: number) {
  if (Platform.OS === 'ios') ActionSheetIOS.showActionSheetWithOptions({ title, options: [...options, 'Cancel'], cancelButtonIndex: options.length, destructiveButtonIndex: destructive }, (i) => { if (i < options.length) onPick(i); });
  else Alert.alert(title, undefined, [...options.map((o, i) => ({ text: o, onPress: () => onPick(i) })), { text: 'Cancel', style: 'cancel' as const }]);
}
export function report(kind: ReportKind, targetId: string) {
  pick('Why are you reporting this?', REASONS, async (i) => {
    try { await call('/api/reports', { body: { kind, targetId, reason: REASONS[i] } }); Alert.alert('Thanks for telling us', 'PackRocket looks at every report, usually within a day.'); }
    catch (e: any) { Alert.alert("We couldn't send that", e.message); }
  });
}
// Report, plus Block when there is someone to block.
export function safetyMenu(o: { kind: ReportKind; targetId: string; name: string; onBlock?: () => void }) {
  const opts = [`Report ${o.name}`, ...(o.onBlock ? [`Block ${o.name}`] : [])];
  pick(o.name, opts, (i) => {
    if (i === 0) return report(o.kind, o.targetId);
    Alert.alert(`Block ${o.name}?`, "You won't see them in PackRocket again. You can undo this in Profile.", [{ text: 'Cancel', style: 'cancel' }, { text: 'Block', style: 'destructive', onPress: o.onBlock }]);
  }, o.onBlock ? 1 : undefined);
}
