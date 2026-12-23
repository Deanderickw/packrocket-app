import { Platform } from 'react-native';
// PackRocket's colors. Screens use these names, never raw hex values.
// Green is for primary buttons, the active tab, selected states and brand moments; everything else is white and neutral gray.
export const C = {
  green: '#00853E', greenDown: '#006F34',
  ink: '#121413', ink2: '#3B3F3C', mut: '#686D69', faint: '#9EA29F',
  line: '#EAEBEA', border: '#D5D7D5', fill: '#F4F5F4', bg: '#FFFFFF',
  night: '#121413', night2: '#2B2E2C',
  warn: '#FFF5DE', danger: '#FCEBE7', red: '#C4361F',
  kraft: '#D9AE7A', sand: '#F8EFE0',
  // Older names, kept so nothing breaks: both are now neutral.
  mint: '#F4F5F4', onGreen: 'rgba(255,255,255,0.86)',
};
// Corner radii: small controls, buttons and fields, panels. Pills use 99.
export const R = { s: 8, m: 12, l: 16 };
export const F = { h6: 'Gabarito_600SemiBold', h7: 'Gabarito_700Bold', h8: 'Gabarito_800ExtraBold', slab: 'AlfaSlabOne_400Regular', script: 'Yellowtail_400Regular', tall: 'BebasNeue_400Regular', retro: 'Righteous_400Regular' };
export const shadow = Platform.select({ web: { boxShadow: '0 1px 2px rgba(0,0,0,.06), 0 6px 16px rgba(0,0,0,.06)' } as object, default: { shadowColor: '#000', shadowOpacity: 0.07, shadowRadius: 10, shadowOffset: { width: 0, height: 3 } } });
