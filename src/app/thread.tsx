import { useLocalSearchParams } from 'expo-router';
import { ThreadView } from '../ui/ThreadView';

// Chat for a request, as its own screen.
export default function Thread() {
  const { lead } = useLocalSearchParams<{ lead?: string }>();
  return <ThreadView lead={lead} />;
}
