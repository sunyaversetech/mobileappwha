import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { LegalNote, Logo, SocialButtons } from '@/components/brand';
import { AppText, Button, Checkbox, IconButton, Screen, ScrollBody, Segmented, Tap, TextField, useTopInset } from '@/components/ui';
import { colors, size, spacing } from '@/theme';

type Mode = 'signin' | 'signup';

/** Sign in / sign up (Auth mode=signin|signup). */
export default function Auth() {
  const params = useLocalSearchParams<{ mode?: Mode }>();
  const [mode, setMode] = useState<Mode>(params.mode === 'signup' ? 'signup' : 'signin');
  const [show, setShow] = useState(false);
  const [news, setNews] = useState(true);
  const top = useTopInset(spacing.x6);
  const up = mode === 'signup';
  const done = () => router.replace('/explore');

  return (
    <Screen>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollBody padX={spacing.x6} padTop={top} padBottom={spacing.x8} gap={spacing.x4} keyboardShouldPersistTaps="handled">
          <View style={styles.top}>
            <Logo width={64} />
            <IconButton icon="close" accessibilityLabel="Close" onPress={done} iconSize={size.iconLg} style={styles.close} />
          </View>

          <View style={styles.titles}>
            <AppText variant="hero" lineHeight={34}>
              {up ? 'Create your account' : 'Welcome back'}
            </AppText>
            <AppText variant="bodyLg" color="inkMuted">
              {up ? 'Save events, book services and keep all your tickets in one place.' : 'Log in to see your tickets, bookings and saved events.'}
            </AppText>
          </View>

          <Segmented
            large
            items={[
              { key: 'signin', label: 'Log in' },
              { key: 'signup', label: 'Sign up' },
            ]}
            value={mode}
            onChange={setMode}
          />

          <View style={styles.form}>
            {up ? (
              <View style={styles.row}>
                <TextField label="First name" placeholder="First name" autoComplete="given-name" containerStyle={styles.flex} />
                <TextField label="Last name" placeholder="Last name" autoComplete="family-name" containerStyle={styles.flex} />
              </View>
            ) : null}
            <TextField label="Email" placeholder="name@email.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
            <TextField
              label="Password"
              placeholder={up ? 'At least 8 characters' : 'Your password'}
              secureTextEntry={!show}
              autoComplete={up ? 'new-password' : 'current-password'}
              right={
                <Tap onPress={() => setShow(!show)} accessibilityLabel={show ? 'Hide password' : 'Show password'} style={styles.show}>
                  <AppText variant="bodySm" weight="semibold" color="link">
                    {show ? 'Hide' : 'Show'}
                  </AppText>
                </Tap>
              }
            />
            {up ? (
              <Tap onPress={() => setNews(!news)} style={styles.news} accessibilityRole="checkbox" accessibilityState={{ checked: news }}>
                <Checkbox selected={news} />
                <AppText variant="bodySm" color="inkSoft" lineHeight={19} style={styles.flex}>
                  Send me what’s happening near me each week
                </AppText>
              </Tap>
            ) : (
              <Tap style={styles.forgot}>
                <AppText variant="body" weight="semibold" color="link">
                  Forgot password?
                </AppText>
              </Tap>
            )}
            <Button label={up ? 'Create account' : 'Log in'} size="xl" block onPress={done} style={styles.cta} />
          </View>

          <View style={styles.or}>
            <View style={styles.rule} />
            <AppText variant="caption" weight="semibold" color="inkFaint">
              OR
            </AppText>
            <View style={styles.rule} />
          </View>

          <SocialButtons onPress={done} size="ml" />
          <LegalNote />
          <Tap onPress={done} style={styles.guest}>
            <AppText variant="body" weight="semibold" color="inkMuted">
              Continue as guest
            </AppText>
          </Tap>
        </ScrollBody>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  close: { marginRight: -spacing.ml },
  titles: { gap: spacing.sm },
  form: { gap: spacing.xl },
  row: { flexDirection: 'row', gap: spacing.ml },
  show: { height: size.touch, paddingHorizontal: spacing.ml, justifyContent: 'center', marginRight: -spacing.md },
  news: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.lg },
  forgot: { alignSelf: 'flex-end', minHeight: size.chipSm, justifyContent: 'center' },
  cta: { marginTop: spacing.xs },
  or: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  rule: { flex: 1, height: size.hairline, backgroundColor: colors.border },
  guest: { alignSelf: 'center', minHeight: size.touch, justifyContent: 'center' },
});
