import { Linking } from 'react-native';
import { useAuth } from '../../lib/auth';
import { SUPPORT_EMAIL } from '../../lib/links';
import { T } from '../../ui/kit';
import { Group, Row, Screen } from '../../ui/settingsKit';
import { C } from '../../ui/theme';

// The sign-in email. Changing it goes through support from the current address, so someone holding
// an unlocked phone can't move the account to their own email.
export default function Email() {
  const a = useAuth(), email = a.session?.email ?? '';
  return <Screen title="Email address">
    <Group><Row icon="mail" title={email} sub="You sign in with this, and receipts and booking emails go here." /></Group>
    <T size={14} color={C.mut}>To change it, email support from this address with the new one. We'll confirm with both addresses, then move your account.</T>
    <Group><Row icon="mail" title="Ask to change my email" onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Change my PackRocket email')}&body=${encodeURIComponent(`Please change my ${a.session?.role === 'mover' ? 'mover' : 'customer'} account email from ${email} to: `)}`)} /></Group>
  </Screen>;
}
