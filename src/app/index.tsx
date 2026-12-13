import { StyleSheet, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { LegalNote, Logo, SocialButtons } from '@/components/brand';
import { AppText, Button, Icon, Screen, Tap, useBottomInset, useToast } from '@/components/ui';
import { useAuth } from '@/store/AuthStore';
import { colors, palette, size, spacing } from '@/theme';

const GLOW = 640;

/** Welcome — first screen of the app. */
export default function Welcome() {
  const bottom = useBottomInset(spacing.x9);
  const toast = useToast();
  const { status } = useAuth();
  const toExplore = () => router.replace('/explore');

  // A stored session skips the welcome screen.
  if (status === 'loading') return <Screen>{null}</Screen>;
  if (status === 'signedIn') return <Redirect href="/explore" />;

  return (
    <Screen>
      <Svg width={GLOW} height={GLOW} style={styles.glow} pointerEvents="none">
        <Defs>
          <RadialGradient id="glow" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={palette.blue500} stopOpacity={0.1} />
            <Stop offset="0.62" stopColor={palette.blue500} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={GLOW / 2} cy={GLOW / 2} r={GLOW / 2} fill="url(#glow)" />
      </Svg>

      <View style={styles.brand}>
        <Logo width={168} />
        <View style={styles.copy}>
          <AppText variant="label" color="accent" tracking="caps">
            EVENTS · TICKETS · SERVICES
          </AppText>
          <AppText variant="hero" align="center">
            {'Everything happening\naround you.'}
          </AppText>
          <AppText variant="bodyLg" color="inkMuted" align="center" lineHeight={23} style={styles.lede}>
            Discover what’s on, book tickets and find trusted local services across Australia.
          </AppText>
        </View>
      </View>

      <View style={[styles.actions, { paddingBottom: bottom }]}>
        <SocialButtons onPress={() => toast('Use your email for now — Apple and Google sign-in are coming soon', 'info')} appleFilled />
        <Button label="Continue with email" icon="mail" variant="outline" size="xl" block onPress={() => router.push('/auth')} />
        <Tap onPress={toExplore} style={styles.guest}>
          <AppText variant="body" weight="semibold" color="inkMuted">
            Browse as guest
          </AppText>
        </Tap>
        <LegalNote />
        <View style={styles.biz}>
          <Tap onPress={() => router.push('/add-business')} style={styles.bizLink}>
            <AppText variant="body" color="inkMuted">
              Run events or services?{' '}
              <AppText variant="body" weight="semibold" color="link">
                WHA for Business
              </AppText>
            </AppText>
            <Icon name="chevronRight" size={size.iconSm + 2} color="link" />
          </Tap>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  glow: { position: 'absolute', left: -125, top: -330 },
  brand: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: spacing.x14, paddingHorizontal: spacing.x10, gap: spacing.x12 },
  copy: { alignItems: 'center', gap: spacing.xl },
  lede: { maxWidth: 290 },
  actions: { paddingHorizontal: spacing.x6, paddingTop: spacing.x6, gap: spacing.ml },
  guest: { alignSelf: 'center', minHeight: size.chip, justifyContent: 'center' },
  biz: { marginTop: spacing.sm, paddingTop: spacing.xl, borderTopWidth: size.hairline, borderTopColor: colors.hairline, alignItems: 'center' },
  bizLink: { minHeight: size.avatarSm, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
