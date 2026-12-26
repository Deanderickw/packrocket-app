import { Platform } from 'react-native';
// PackRocket palette: signature green for actions and active states, white surfaces, charcoal text and icons,
// neutral grays for secondary text, lines and quiet fills. Red only for errors. Mover truck colors live in lib/movers.ts.
export const C = { green: '#00853E', ink: '#141414', night: '#141414', night2: '#2A2A2A', mut: '#5F6368', line: '#E5E5E5', fill: '#F3F3F3', mint: '#F3F3F3', kraft: '#D9AE7A', sand: '#F3F3F3', onGreen: 'rgba(255,255,255,0.88)', red: '#C93A22', bg: '#FFFFFF', border: '#D0D0D0', faint: '#9AA0A6', ink2: '#2B2B2B' };
// Extra names used by the sign-in screens, set to the existing palette.
export const R = { s: 8, m: 16, l: 18 };
export const F = { h6: 'Gabarito_600SemiBold', h7: 'Gabarito_700Bold', h8: 'Gabarito_800ExtraBold', slab: 'AlfaSlabOne_400Regular', script: 'Yellowtail_400Regular', tall: 'BebasNeue_400Regular', retro: 'Righteous_400Regular' };
export const shadow = Platform.select({ web: { boxShadow: '0 4px 14px rgba(0,0,0,.10)' } as object, default: { shadowColor: '#000', shadowOpacity: 0.10, shadowRadius: 12, shadowOffset: { width: 0, height: 5 } } });
