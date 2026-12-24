import { Stack } from 'expo-router';

// The mover's business pages: calendar, performance, history and the profile editor.
export default function BusinessLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#fff' } }}>
    <Stack.Screen name="edit" options={{ gestureEnabled: false }} />
  </Stack>;
}
