import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { call } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { DEMO_TOKEN } from '../../lib/demoMover';
import { useStore } from '../../lib/store';
import { T } from '../../ui/kit';
import { Group, Row, Screen } from '../../ui/settingsKit';
import { C } from '../../ui/theme';

const NAMES: Record<string, string> = { email: 'Email and password', apple: 'Sign in with Apple', google: 'Sign in with Google' };
export default function Privacy() {
  const a = useAuth(), s = useStore(), [providers, setProviders] = useState<string[] | null>(null), sample = a.session?.accessToken === DEMO_TOKEN;
  useEffect(() => { if (!sample) call('/api/account/security').then((r) => setProviders(r.providers ?? [])).catch(() => setProviders([])); }, [sample]);
  return <Screen title="Privacy and security">
    <Group title="How you sign in">{(providers ?? []).map((p) => <Row key={p} icon="lock" title={NAMES[p] ?? p} />)}{providers?.length === 0 && <T color={C.mut}>Couldn't load this right now.</T>}</Group>
    {providers?.includes('email') && <Group><Row icon="lock" title="Change password" onPress={() => router.push('/change-password')} /></Group>}
    <Group title="Who sees what" note="Your phone number goes to a mover only after you book them. Movers see only their own requests and customers. Nobody can delete your messages but you, and only from your own list.">
      {a.session?.role !== 'mover' && <Row icon="flag" title={s.blocked.length ? `Blocked movers: ${s.blocked.length}` : 'No blocked movers'} sub={s.blocked.length ? 'Tap to unblock them all' : undefined} onPress={s.blocked.length ? s.unblockAll : undefined} />}
    </Group>
  </Screen>;
}
