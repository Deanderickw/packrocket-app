// Remembers whether the mover's profile editor has changes that aren't saved yet, so leaving it
// (switching tabs) can ask first. Also holds the draft, so Preview shows unsaved changes.
import type { Mover } from './types';
let dirty = false, draft: Mover | null = null;
export const setUnsaved = (v: boolean) => { dirty = v; };
export const hasUnsaved = () => dirty;
export const setDraft = (m: Mover | null) => { draft = m; };
export const getDraft = () => draft;
