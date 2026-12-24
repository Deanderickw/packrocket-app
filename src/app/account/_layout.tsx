import { Stack } from 'expo-router';

// Settings opens as one sheet; its pages slide in inside it.
export default function AccountLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#fff' } }} />;
}
