import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { photos } from '@/assets/images';
import { AppText, Button, Screen, type ButtonSize } from '@/components/ui';
import { colors, spacing } from '@/theme';

/** Logo artwork is 632×328. */
const LOGO_RATIO = 328 / 632;

export function Logo({ width }: { width: number }) {
  return <Image source={photos.logo} accessibilityLabel="What’s Happening Australia" style={{ width, height: width * LOGO_RATIO }} contentFit="contain" />;
}

/** Logo width on the launch screen; keep in step with `imageWidth` of expo-splash-screen in app.json. */
export const SPLASH_LOGO_W = 170;

/** The launch screen's look (white, logo in the middle), shown while the app checks for a stored session. */
export function BrandSplash() {
  return (
    <Screen avoidKeyboard={false} style={styles.splash}>
      <View accessible accessibilityRole="progressbar" accessibilityLabel="Loading">
        <Logo width={SPLASH_LOGO_W} />
      </View>
    </Screen>
  );
}

/** Apple + Google sign-in buttons shared by Welcome and Auth. */
export function SocialButtons({ onPress, size = 'xl', appleFilled }: { onPress: () => void; size?: ButtonSize; appleFilled?: boolean }) {
  return (
    <View style={styles.stack}>
      <Button label="Continue with Apple" icon="apple" variant={appleFilled ? 'primary' : 'outline'} size={size} elevated={appleFilled} onPress={onPress} block />
      <Button label="Continue with Google" icon="google" variant="outline" size={size} onPress={onPress} block />
    </View>
  );
}

/** "By continuing you agree to our Terms and Privacy Policy." */
export function LegalNote() {
  return (
    <AppText variant="caption" color="inkFaint" align="center" lineHeight={18}>
      By continuing you agree to our{' '}
      <AppText variant="caption" style={styles.link}>
        Terms
      </AppText>{' '}
      and{' '}
      <AppText variant="caption" style={styles.link}>
        Privacy Policy
      </AppText>
      .
    </AppText>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing.ml },
  link: { color: colors.ink, textDecorationLine: 'underline' },
  splash: { alignItems: 'center', justifyContent: 'center' },
});
