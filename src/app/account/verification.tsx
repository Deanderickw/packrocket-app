import { useEffect, useState } from 'react';
import { Linking } from 'react-native';
import { call } from '../../lib/api';
import { SUPPORT_EMAIL } from '../../lib/links';
import { ErrorLine } from '../../ui/form';
import { T } from '../../ui/kit';
import { Group, Row, Screen } from '../../ui/settingsKit';
import { C } from '../../ui/theme';

const STATUS = { live: ['Approved and live', 'Customers can find you and send requests.'], in_review: ['In review', "PackRocket is checking your profile. You'll get an email and a notification when it's live."], not_approved: ['Not approved', 'Email support to find out what to change.'] } as const;
export default function Verification() {
  const [r, setR] = useState<{ status: keyof typeof STATUS; verified: boolean } | null>(null), [err, setErr] = useState('');
  useEffect(() => { call('/api/account/profile', { query: { role: 'mover' } }).then(setR).catch((e) => setErr(e.message)); }, []);
  return <Screen title="Business verification">
    <ErrorLine text={err} />
    {r && <Group>
      <Row icon="shield" title={STATUS[r.status]?.[0] ?? 'In review'} sub={STATUS[r.status]?.[1]} />
      <Row icon="check" title={r.verified ? 'PackRocket verified' : 'Not verified yet'} sub={r.verified ? 'The verified badge shows on your profile.' : 'PackRocket adds the verified badge after checking your business.'} />
    </Group>}
    <T size={14} color={C.mut}>PackRocket doesn't check insurance. You choose what your profile says about it in Edit public profile.</T>
    <Group><Row icon="mail" title="Ask about verification" onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Verification')}`)} /></Group>
  </Screen>;
}
