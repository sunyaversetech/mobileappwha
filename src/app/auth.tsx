import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { errorMessage } from '@/api/errors';
import { authApi } from '@/api/services/auth';
import type { TwoStepChallenge } from '@/api/services/security';
import { LegalNote, Logo, SocialButtons } from '@/components/brand';
import { AppText, Button, Checkbox, IconButton, Screen, ScrollBody, Segmented, Tap, TextField, useToast, useTopInset } from '@/components/ui';
import { PasskeyUnavailableError, passkeysSupported } from '@/lib/passkeys';
import { useGoogleSignIn } from '@/lib/useGoogleSignIn';
import { useAuth } from '@/store/AuthStore';
import { colors, size, spacing } from '@/theme';

type Mode = 'signin' | 'signup';
/** Steps after the main form: confirm the sign-up code, ask for a reset code, set a new password, enter the two-step code. */
type Step = 'form' | 'verify' | 'forgot' | 'reset' | 'twostep';

const MIN_PASSWORD = 8;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const CTA: Record<Exclude<Step, 'form'>, string> = { verify: 'Verify and create account', forgot: 'Send code', reset: 'Save new password', twostep: 'Verify and log in' };

/** Sign in / sign up (Auth mode=signin|signup), with email-code, password-reset and two-step steps, and passkey log in. */
export default function Auth() {
  const params = useLocalSearchParams<{ mode?: Mode; next?: string }>();
  const { signIn, finishTwoStep, signInWithPasskey, register } = useAuth();
  const toast = useToast();
  const [mode, setMode] = useState<Mode>(params.mode === 'signup' ? 'signup' : 'signin');
  const [step, setStep] = useState<Step>('form');
  const [show, setShow] = useState(false);
  const [news, setNews] = useState(true);
  const [form, setForm] = useState({ first: '', last: '', email: '', password: '', code: '' });
  const [errors, setErrors] = useState<Partial<Record<keyof typeof form | 'form', string>>>({});
  const [busy, setBusy] = useState(false);
  const [challenge, setChallenge] = useState<TwoStepChallenge | null>(null);
  const [passkeyBusy, setPasskeyBusy] = useState(false);
  const [canPasskey] = useState(passkeysSupported);
  const top = useTopInset(spacing.x6);
  const up = mode === 'signup';

  const close = () => (router.canGoBack() ? router.back() : router.replace('/explore'));
  const finish = () => {
    if (params.next) router.replace(params.next as never);
    else if (router.canGoBack()) router.back();
    else router.replace('/explore');
  };
  const google = useGoogleSignIn(finish);
  const field = (k: keyof typeof form) => ({
    value: form[k],
    error: errors[k],
    onChangeText: (v: string) => {
      setForm((f) => ({ ...f, [k]: v }));
      if (errors[k] || errors.form) setErrors({});
    },
  });

  /** Runs a request with the button spinner; shows the server's message on the form. */
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      setErrors({ form: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  const checkEmail = () => (EMAIL.test(form.email.trim()) ? null : 'Enter a valid email address');

  const submit = () => {
    const next: typeof errors = {};
    const emailErr = checkEmail();
    if (emailErr) next.email = emailErr;
    if (up) {
      if (!form.first.trim()) next.first = 'Required';
      if (!form.last.trim()) next.last = 'Required';
      if (form.password.length < MIN_PASSWORD) next.password = `At least ${MIN_PASSWORD} characters`;
    } else if (!form.password) next.password = 'Enter your password';
    setErrors(next);
    if (Object.keys(next).length) return;

    run(async () => {
      if (up) {
        await authApi.sendEmailCode(form.email);
        setForm((f) => ({ ...f, code: '' }));
        setStep('verify');
      } else {
        await logIn();
      }
    });
  };

  /** Logs in with the form's email and password; with two-step on, moves to the code step instead. */
  const logIn = async (done?: string) => {
    const answer = await signIn(form.email, form.password);
    if ('challenge_id' in answer) {
      setChallenge(answer);
      setForm((f) => ({ ...f, code: '' }));
      setStep('twostep');
      return;
    }
    if (done) toast(done);
    finish();
  };

  const verifyTwoStep = () => {
    if (form.code.trim().length !== 6) return setErrors({ code: 'Enter the 6-digit code' });
    run(async () => {
      if (!challenge) return back();
      await finishTwoStep(challenge.challenge_id, form.code.trim());
      finish();
    });
  };

  const passkey = async () => {
    if (passkeyBusy) return;
    setPasskeyBusy(true);
    setErrors({});
    try {
      if (await signInWithPasskey()) finish();
    } catch (e) {
      if (!(e instanceof PasskeyUnavailableError) && __DEV__) console.warn('Passkey log in failed', e);
      setErrors({ form: errorMessage(e, 'Couldn’t log in with a passkey. Use your password instead.') });
    } finally {
      setPasskeyBusy(false);
    }
  };

  const verify = () => {
    if (form.code.trim().length !== 6) return setErrors({ code: 'Enter the 6-digit code' });
    run(async () => {
      await authApi.verifyEmailCode(form.email, form.code.trim());
      await register({ first_name: form.first.trim(), last_name: form.last.trim(), email: form.email, password: form.password, marketing_opt_in: news });
      toast('Welcome to WHA');
      finish();
    });
  };

  const sendReset = () => {
    const emailErr = checkEmail();
    if (emailErr) return setErrors({ email: emailErr });
    run(async () => {
      await authApi.forgotPassword(form.email);
      setForm((f) => ({ ...f, code: '', password: '' }));
      setStep('reset');
    });
  };

  const reset = () => {
    const next: typeof errors = {};
    if (form.code.trim().length !== 6) next.code = 'Enter the 6-digit code';
    if (form.password.length < MIN_PASSWORD) next.password = `At least ${MIN_PASSWORD} characters`;
    setErrors(next);
    if (Object.keys(next).length) return;
    run(async () => {
      await authApi.resetPassword(form.email, form.code.trim(), form.password);
      toast('Password updated');
      await logIn();
    });
  };

  const resend = () =>
    run(async () => {
      if (step === 'twostep') {
        if (!challenge) return back();
        setChallenge(await authApi.resendTwoStep(challenge.challenge_id));
      } else await (step === 'verify' ? authApi.sendEmailCode(form.email) : authApi.forgotPassword(form.email));
      toast('New code sent');
    });

  const back = () => {
    setErrors({});
    setStep('form');
  };

  const passwordField = (placeholder: string, autoComplete: 'new-password' | 'current-password') => (
    <TextField
      label="Password"
      placeholder={placeholder}
      secureTextEntry={!show}
      autoComplete={autoComplete}
      {...field('password')}
      right={
        <Tap onPress={() => setShow(!show)} accessibilityLabel={show ? 'Hide password' : 'Show password'} style={styles.show}>
          <AppText variant="bodySm" weight="semibold" color="link">
            {show ? 'Hide' : 'Show'}
          </AppText>
        </Tap>
      }
    />
  );

  const formError = errors.form ? (
    <AppText variant="bodySm" color="danger" accessibilityLiveRegion="polite">
      {errors.form}
    </AppText>
  ) : null;

  const codeField = (
    <TextField label="Code" placeholder="6-digit code" keyboardType="number-pad" maxLength={6} autoComplete="one-time-code" textContentType="oneTimeCode" {...field('code')} />
  );

  const titles: Record<Step, [string, string]> = {
    form: up
      ? ['Create your account', 'Save events, book services and keep all your tickets in one place.']
      : ['Welcome back', 'Log in to see your tickets, bookings and saved events.'],
    verify: ['Check your email', `We sent a 6-digit code to ${form.email.trim()}. Enter it to finish creating your account.`],
    forgot: ['Reset your password', 'Enter the email on your account and we’ll send you a code.'],
    reset: ['Set a new password', `Enter the code we sent to ${form.email.trim()} and choose a new password.`],
    twostep: ['Enter your code', `Two-step verification is on. We sent a 6-digit code to ${challenge?.email ?? 'your email'}.`],
  };

  return (
    <Screen>
      <>
        <ScrollBody padX={spacing.x6} padTop={top} padBottom={spacing.x8} gap={spacing.x4} keyboardShouldPersistTaps="handled">
          <View style={styles.top}>
            {step === 'form' ? <Logo width={64} /> : <IconButton icon="back" accessibilityLabel="Back" onPress={back} iconSize={size.iconLg} style={styles.backBtn} />}
            <IconButton icon="close" accessibilityLabel="Close" onPress={close} iconSize={size.iconLg} style={styles.close} />
          </View>

          <View style={styles.titles}>
            <AppText variant="hero" lineHeight={34}>
              {titles[step][0]}
            </AppText>
            <AppText variant="bodyLg" color="inkMuted">
              {titles[step][1]}
            </AppText>
          </View>

          {step === 'form' ? (
            <>
              <Segmented
                large
                items={[
                  { key: 'signin', label: 'Log in' },
                  { key: 'signup', label: 'Sign up' },
                ]}
                value={mode}
                onChange={(m) => {
                  setMode(m);
                  setErrors({});
                }}
              />

              <View style={styles.form}>
                {up ? (
                  <View style={styles.row}>
                    <TextField label="First name" placeholder="First name" autoComplete="given-name" containerStyle={styles.flex} {...field('first')} />
                    <TextField label="Last name" placeholder="Last name" autoComplete="family-name" containerStyle={styles.flex} {...field('last')} />
                  </View>
                ) : null}
                <TextField label="Email" placeholder="name@email.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" {...field('email')} />
                {passwordField(up ? `At least ${MIN_PASSWORD} characters` : 'Your password', up ? 'new-password' : 'current-password')}
                {up ? (
                  <Tap onPress={() => setNews(!news)} style={styles.news} accessibilityRole="checkbox" accessibilityState={{ checked: news }}>
                    <Checkbox selected={news} />
                    <AppText variant="bodySm" color="inkSoft" lineHeight={19} style={styles.flex}>
                      Send me what’s happening near me each week
                    </AppText>
                  </Tap>
                ) : (
                  <Tap
                    style={styles.forgot}
                    onPress={() => {
                      setErrors({});
                      setStep('forgot');
                    }}
                  >
                    <AppText variant="body" weight="semibold" color="link">
                      Forgot password?
                    </AppText>
                  </Tap>
                )}
                {formError}
                <Button label={up ? 'Create account' : 'Log in'} size="xl" block loading={busy} onPress={submit} style={styles.cta} />
                {!up && canPasskey ? <Button label="Log in with a passkey" icon="lock" variant="outline" size="xl" block loading={passkeyBusy} onPress={() => void passkey()} /> : null}
              </View>

              <View style={styles.or}>
                <View style={styles.rule} />
                <AppText variant="caption" weight="semibold" color="inkFaint">
                  OR
                </AppText>
                <View style={styles.rule} />
              </View>

              <SocialButtons onApple={() => toast('Apple sign-in is coming soon. Use Google or your email for now.', 'info')} onGoogle={google.start} googleBusy={google.busy} size="ml" />
              <LegalNote />
              <Tap onPress={close} style={styles.guest}>
                <AppText variant="body" weight="semibold" color="inkMuted">
                  Continue as guest
                </AppText>
              </Tap>
            </>
          ) : (
            <View style={styles.form}>
              {step === 'forgot' ? (
                <TextField label="Email" placeholder="name@email.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" {...field('email')} />
              ) : (
                codeField
              )}
              {step === 'reset' ? passwordField(`At least ${MIN_PASSWORD} characters`, 'new-password') : null}
              {formError}
              <Button
                label={CTA[step]}
                size="xl"
                block
                loading={busy}
                onPress={{ verify, forgot: sendReset, reset, twostep: verifyTwoStep }[step]}
                style={styles.cta}
              />
              {step !== 'forgot' ? (
                <Tap onPress={resend} disabled={busy} style={styles.guest}>
                  <AppText variant="body" weight="semibold" color="link">
                    Send a new code
                  </AppText>
                </Tap>
              ) : null}
            </View>
          )}
        </ScrollBody>
      </>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  close: { marginRight: -spacing.ml },
  backBtn: { marginLeft: -spacing.ml },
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
