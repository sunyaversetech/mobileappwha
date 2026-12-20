import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Redirect, router } from 'expo-router';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { BrandSplash, LegalNote, Logo, SocialButtons } from '@/components/brand';
import { AppText, Button, Icon, Screen, Tap, useBottomInset, useToast, useTopInset } from '@/components/ui';
import { useGoogleSignIn } from '@/lib/useGoogleSignIn';
import { useAuth } from '@/store/AuthStore';
import { colors, palette, size, spacing } from '@/theme';

const GLOW = 640;
const LOGO_W = 168;
const LOGO_W_COMPACT = 132;
/** Shorter than a Pro Max: tighter spacing so it fits without scrolling where it can. */
const COMPACT_H = 900;

/** Welcome — first screen of the app. */
export default function Welcome() {
  const { height } = useWindowDimensions();
  const compact = height < COMPACT_H;
  const top = useTopInset(compact ? spacing.x4 : spacing.x14);
  const bottom = useBottomInset(compact ? spacing.x4 : spacing.x9);
  const toast = useToast();
  const { status } = useAuth();
  // Once signed in, the Redirect below takes over.
  const google = useGoogleSignIn();
  const toExplore = () => router.replace('/explore');

  // A stored session skips the welcome screen; the logo stays up while it's checked.
  if (status === 'loading') return <BrandSplash />;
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

      <ScrollView bounces={false} showsVerticalScrollIndicator={false} contentContainerStyle={[styles.page, { paddingTop: top }]}>
        <View style={[styles.brand, compact && styles.brandCompact]}>
          <Logo width={compact ? LOGO_W_COMPACT : LOGO_W} />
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

        <View style={[styles.actions, compact && styles.actionsCompact, { paddingBottom: bottom }]}>
          <SocialButtons onApple={() => toast('Apple sign-in is coming soon. Use Google or your email for now.', 'info')} onGoogle={google.start} googleBusy={google.busy} appleFilled size={compact ? 'lg' : 'xl'} />
          <Button label="Continue with email" icon="mail" variant="outline" size={compact ? 'lg' : 'xl'} block onPress={() => router.push('/auth')} />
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
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  glow: { position: 'absolute', left: -125, top: -330 },
  page: { flexGrow: 1 },
  brand: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.x6, gap: spacing.x12 },
  brandCompact: { gap: spacing.x6 },
  copy: { alignItems: 'center', gap: spacing.xl },
  lede: { maxWidth: 290 },
  actions: { paddingHorizontal: spacing.x6, paddingTop: spacing.x6, gap: spacing.ml },
  actionsCompact: { paddingTop: spacing.x4, gap: spacing.md },
  guest: { alignSelf: 'center', minHeight: size.chip, justifyContent: 'center' },
  biz: { marginTop: spacing.sm, paddingTop: spacing.xl, borderTopWidth: size.hairline, borderTopColor: colors.hairline, alignItems: 'center' },
  bizLink: { minHeight: size.avatarSm, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
