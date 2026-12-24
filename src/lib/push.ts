import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { Platform } from 'react-native';
import { call } from './api';

// Push notifications: new requests and bookings for movers; prices, messages and updates for
// customers. The phone's Expo token is sent to PackRocket after the person says yes.
const KEY = 'packrocket.pushToken';

// Shown even while the app is open, as a banner at the top.
// A new message in the chat that's already open on screen doesn't pop a banner.
let openChat: string | null = null;
export const viewingChat = (lead: string | null) => { openChat = lead; };
Notifications.setNotificationHandler({
  handleNotification: async (n) => {
    const url = n.request.content.data?.url, here = !!openChat && typeof url === 'string' && url === `/thread?lead=${openChat}`;
    return { shouldPlaySound: !here, shouldSetBadge: false, shouldShowBanner: !here, shouldShowList: !here };
  },
});

export async function pushStatus() {
  if (Platform.OS === 'web') return 'unavailable' as const;
  return (await Notifications.getPermissionsAsync()).status;
}

// Asks once (iOS shows its own prompt), then registers this phone for the signed-in account.
// Returns false if they said no; it never throws, so it can't get in the way of anything else.
export async function enablePush(ask = true): Promise<boolean> {
  try {
    if (Platform.OS === 'web') return false;
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted' && ask) status = (await Notifications.requestPermissionsAsync()).status;
    if (status !== 'granted') return false;
    const projectId = Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    await call('/api/push/register', { body: { token, platform: Platform.OS } });
    await AsyncStorage.setItem(KEY, token);
    return true;
  } catch { return false; }
}

// Before signing out: this phone stops getting that account's notifications.
export async function disablePush() {
  try {
    const token = await AsyncStorage.getItem(KEY);
    if (token) await call('/api/push/unregister', { body: { token } });
    await AsyncStorage.removeItem(KEY);
  } catch { /* signing out goes ahead regardless */ }
}

// Tapping a notification opens what it's about. Only PackRocket's own screens are allowed.
const SAFE = /^\/(job|request)\/[0-9a-f-]{36}$|^\/(thread|booked)\?lead=[0-9a-f-]{36}$|^\/pro$|^\/moves$/i;
function open(url?: unknown) { if (typeof url === 'string' && SAFE.test(url)) router.push(url as any); }
export function listenForTaps() {
  if (Platform.OS === 'web') return () => {};
  // A tap that launched the app from closed.
  Notifications.getLastNotificationResponseAsync().then((r) => r && open(r.notification.request.content.data?.url)).catch(() => {});
  const sub = Notifications.addNotificationResponseReceivedListener((r) => open(r.notification.request.content.data?.url));
  return () => sub.remove();
}
