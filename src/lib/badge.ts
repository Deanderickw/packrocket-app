// Tells the tab bars to recount unread messages right away (after a chat is read, archived or
// removed), instead of waiting for the next 30-second check.
const listeners = new Set<() => void>();
export const onUnreadChange = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
export const unreadChanged = () => listeners.forEach((fn) => fn());
