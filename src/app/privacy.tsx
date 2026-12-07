import { View } from 'react-native';
import { Header, MenuRow, Screen, ScrollBody } from '@/components/ui';
import { spacing } from '@/theme';

/** Privacy & security (PrivacySecurity). */
export default function PrivacySecurity() {
  return (
    <Screen>
      <Header title="Privacy & security" large />
      <ScrollBody padTop={spacing.x4}>
        <View>
          <MenuRow icon="lock" label="Change password" />
          <MenuRow icon="shield" label="Two-step verification" value="Off" />
          <MenuRow icon="lines" label="Download my data" />
          <MenuRow icon="document" label="Privacy policy" last />
        </View>
      </ScrollBody>
    </Screen>
  );
}
