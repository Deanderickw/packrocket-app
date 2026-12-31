import { useWindowDimensions } from 'react-native';

// Screen-size rules for iPhone and iPad. Everything is decided from the window's width, never the
// device model, so iPad Split View and Slide Over get the iPhone layout when the window is narrow.
export const WIDE = 700; // iPad (and wide windows): from here pages use the extra room
export const LARGE = 1000; // iPad in landscape and the 13-inch iPad Pro: side-by-side panes
export const READ = 720; // the widest a column of text, forms and settings gets
export const PAGE = 1120; // the widest a multi-column page gets

export function useLayout() {
  const { width, height } = useWindowDimensions();
  const wide = width >= WIDE, large = width >= LARGE;
  const gutter = wide ? 32 : 20; // space between the screen edge and the content
  const page = Math.min(width, PAGE); // usable width for a multi-column page
  // How many columns of cards at least `min` wide fit across the page, 1 on iPhone.
  const cols = (min: number, max = 4) => (wide ? Math.max(1, Math.min(max, Math.floor((page - gutter * 2 + 16) / (min + 16)))) : 1);
  // The width of one card in an n-column grid with 16 between cards.
  const cell = (n: number) => (page - gutter * 2 - 16 * (n - 1)) / n;
  return { width, height, wide, large, landscape: width > height, gutter, page, cols, cell };
}

// Style for a centered column: on iPhone it is the full width, on iPad it stops at `max` and sits in the
// middle, so lines of text and buttons stay a comfortable length instead of stretching edge to edge.
export const column = (max = READ) => ({ width: '100%' as const, maxWidth: max, alignSelf: 'center' as const });

// Screens that lay themselves out for iPad (tabs, chat, mover profile, request, job). Every other
// screen is a form or something to read: on iPad it sits in a centered column, the way iPad apps
// show sheets, instead of stretching across the screen.
export const OWN_LAYOUT = ['(tabs)', 'pro', 'mover/[id]', 'request/[id]', 'booked', 'thread', 'job/[id]', 'service-area/[id]', 'edit-items', 'index'];
export const SHEET = 680;
