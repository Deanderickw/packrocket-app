import { Platform } from 'react-native';
export const C = { green: '#00853E', ink: '#10261A', night: '#0A2416', night2: '#1F4330', mut: '#5A6B61', line: '#E3E9E5', fill: '#EEF4F0', mint: '#E1F3E8', kraft: '#D9AE7A', sand: '#F8EFE0', onGreen: '#E4F7EB', red: '#C93A22', bg: '#FFFFFF', border: '#BCCBC2', faint: '#9DB0A4', ink2: '#2B3F33' };
// Extra names used by the sign-in screens, set to the existing palette.
export const R = { s: 8, m: 16, l: 18 };
export const F = { h6: 'Gabarito_600SemiBold', h7: 'Gabarito_700Bold', h8: 'Gabarito_800ExtraBold', slab: 'AlfaSlabOne_400Regular', script: 'Yellowtail_400Regular', tall: 'BebasNeue_400Regular', retro: 'Righteous_400Regular' };
export const shadow = Platform.select({ web: { boxShadow: '0 4px 14px rgba(16,38,26,.14)' } as object, default: { shadowColor: '#10261A', shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width: 0, height: 5 } } });
