import { Children, type ReactNode, useState } from 'react';
import { View } from 'react-native';
import { WIDE } from '../lib/layout';
import { useWindowDimensions } from 'react-native';

// Lays its children out in as many columns as fit (each at least `min` wide, at most `max` across).
// On iPhone it is one column and adds nothing; on iPad it measures its own width, so it works
// inside any page, pane or Split View window.
export function Grid({ min, max = 3, gap = 16, rowGap, children }: { min: number; max?: number; gap?: number; rowGap?: number; children: ReactNode }) {
  const { width } = useWindowDimensions(), [w, setW] = useState(0);
  const items = Children.toArray(children).filter(Boolean);
  if (width < WIDE) return <>{items}</>;
  const n = w ? Math.max(1, Math.min(max, Math.floor((w + gap) / (min + gap)))) : 1, cell = w ? (w - gap * (n - 1)) / n : undefined;
  return <View onLayout={(e) => setW(Math.floor(e.nativeEvent.layout.width))} style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: gap, rowGap: rowGap ?? 0 }}>
    {items.map((c, i) => <View key={i} style={{ width: n === 1 ? '100%' : cell }}>{c}</View>)}
  </View>;
}
