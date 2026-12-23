import { useSyncExternalStore } from 'react';

// Whether the opening animation's logo has landed in the home header.
// The header keeps its own logo hidden until then, so two logos never show at once.
let landed = false;
const subs = new Set<() => void>();
export const setLanded = () => { if (landed) return; landed = true; subs.forEach((f) => f()); };
export const useLanded = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => landed, () => landed);
