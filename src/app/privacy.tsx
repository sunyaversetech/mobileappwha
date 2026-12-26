import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { accountKeys, useSecurity } from '@/api/hooks/useAccount';
import { useApiMutation } from '@/api/hooks/useApiMutation';
import { errorCode, errorMessage } from '@/api/errors';
import { securityApi, type PasskeyInfo, type Security, type TwoStepChallenge } from '@/api/services/security';
import { LoadState } from '@/components/common/LoadState';
import { AppText, Button, ConfirmSheet, Header, Icon, MenuRow, Screen, ScrollBody, Sheet, SheetButtons, Tap, TextField, useToast } from '@/components/ui';
import { LEGAL_URLS, openUrl } from '@/lib/links';
import { PasskeyUnavailableError, createPasskey, passkeyName, passkeysSupported } from '@/lib/passkeys';
import { useApp } from '@/store/AppStore';
import { colors, size, spacing } from '@/theme';

type SheetKey = 'password' | 'twoStep' | 'passkeys' | 'data';
type SheetProps = { visible: boolean; onClose: () => void; security: Security };

const MIN_PASSWORD = 8;
const day = (iso: string) => new Date(iso).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' });

/** Privacy & security (PrivacySecurity): password, two-step verification, passkeys, your data and the privacy policy. */
export default function PrivacySecurity() {
  const { signedIn } = useApp();
  const security = useSecurity();
  const [sheet, setSheet] = useState<SheetKey | null>(null);
  // Each opening starts its sheet's form afresh.
  const [opened, setOpened] = useState(0);
  const open = (k: SheetKey) => {
    setOpened((n) => n + 1);
    setSheet(k);
  };
  const close = () => setSheet(null);
  const s = security.data;

  const exportData = useApiMutation(() => securityApi.exportData(), { success: (r) => `We’ve emailed your data to ${r.email}`, onSuccess: close, onError: () => close() });

  const policy = <MenuRow icon="document" label="Privacy policy" last onPress={() => void openUrl(LEGAL_URLS.privacy)} />;

  return (
    <Screen>
      <Header title="Privacy & security" large />
      <ScrollBody padTop={spacing.x4}>
        {signedIn ? (
          <LoadState skeleton="list" skeletonCount={5} query={security}>
            {s ? (
              <View>
                <MenuRow icon="lock" label={s.has_password ? 'Change password' : 'Set a password'} onPress={() => open('password')} />
                <MenuRow icon="shield" label="Two-step verification" value={s.two_step ? 'On' : 'Off'} onPress={() => open('twoStep')} />
                <MenuRow icon="shieldCheck" label="Passkeys" value={s.passkeys.length ? String(s.passkeys.length) : 'None'} onPress={() => open('passkeys')} />
                <MenuRow icon="download" label="Download my data" onPress={() => open('data')} />
                {policy}
              </View>
            ) : null}
          </LoadState>
        ) : (
          <View>{policy}</View>
        )}
      </ScrollBody>

      {s ? (
        <>
          <PasswordSheet key={`pw${opened}`} visible={sheet === 'password'} onClose={close} security={s} />
          <TwoStepSheet key={`ts${opened}`} visible={sheet === 'twoStep'} onClose={close} security={s} onSetPassword={() => open('password')} />
          <PasskeysSheet visible={sheet === 'passkeys'} onClose={close} security={s} />
          <ConfirmSheet
            visible={sheet === 'data'}
            onClose={close}
            title="Download my data"
            message={`We’ll email a file to ${s.email} with everything WHA holds about your account: your details, bookings, tickets, reviews, saved items, deals and points. Card details are held by our payment provider, so they aren’t in it. You can ask once an hour.`}
            confirmLabel="Email my data"
            confirmLoading={exportData.isPending}
            onConfirm={() => exportData.mutate()}
          />
        </>
      ) : null}
    </Screen>
  );
}

/** Keeps the page's copy of the security summary in step with what the server answered. */
function useKeepSecurity() {
  const qc = useQueryClient();
  return (next: Security) => qc.setQueryData(accountKeys.security, next);
}

function Note({ children }: { children: string }) {
  return (
    <AppText variant="body" color="inkMuted" lineHeight={21}>
      {children}
    </AppText>
  );
}

function PasswordField({ label, value, onChangeText, error, isNew }: { label: string; value: string; onChangeText: (v: string) => void; error?: string; isNew?: boolean }) {
  const [show, setShow] = useState(false);
  return (
    <TextField
      label={label}
      placeholder={isNew ? `At least ${MIN_PASSWORD} characters` : 'Your password'}
      secureTextEntry={!show}
      autoCapitalize="none"
      autoComplete={isNew ? 'new-password' : 'current-password'}
      value={value}
      onChangeText={onChangeText}
      error={error}
      right={
        <Tap onPress={() => setShow(!show)} accessibilityLabel={show ? 'Hide password' : 'Show password'} style={styles.show}>
          <AppText variant="bodySm" weight="semibold" color="link">
            {show ? 'Hide' : 'Show'}
          </AppText>
        </Tap>
      }
    />
  );
}

/** Change the password, or set the first one on an account made with Google. */
function PasswordSheet({ visible, onClose, security }: SheetProps) {
  const has = security.has_password;
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [errors, setErrors] = useState<{ current?: string; next?: string }>({});
  const qc = useQueryClient();

  const save = useApiMutation(() => securityApi.changePassword(has ? current : undefined, next), {
    success: (created) => (created ? 'Password set' : 'Password changed'),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: accountKeys.security });
      onClose();
    },
    onError: (e) => {
      setErrors(errorCode(e) === 'WRONG_PASSWORD' ? { current: errorMessage(e) } : { next: errorMessage(e) });
      return true;
    },
  });

  const submit = () => {
    const problems: typeof errors = {};
    if (has && !current) problems.current = 'Enter your current password';
    if (next.length < MIN_PASSWORD) problems.next = `At least ${MIN_PASSWORD} characters`;
    else if (has && next === current) problems.next = 'Choose a different password';
    setErrors(problems);
    if (!Object.keys(problems).length) save.mutate();
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={has ? 'Change password' : 'Set a password'}
      footer={<SheetButtons onCancel={onClose} label={has ? 'Change password' : 'Set password'} loading={save.isPending} onPress={submit} />}
    >
      <Note>
        {has
          ? 'Your other phones and tablets are logged out of the app when you change it. This one stays logged in.'
          : `You log in without a password at the moment. Setting one lets you also log in with ${security.email} and the password.`}
      </Note>
      {has ? <PasswordField label="Current password" value={current} onChangeText={(v) => (setCurrent(v), setErrors({}))} error={errors.current} /> : null}
      <PasswordField label="New password" isNew value={next} onChangeText={(v) => (setNext(v), setErrors({}))} error={errors.next} />
    </Sheet>
  );
}

/** Turn two-step verification on (password, then the emailed code) or off (password). */
function TwoStepSheet({ visible, onClose, security, onSetPassword }: SheetProps & { onSetPassword: () => void }) {
  const on = security.two_step;
  const keep = useKeepSecurity();
  const toast = useToast();
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [pending, setPending] = useState<TwoStepChallenge | null>(null);
  const [error, setError] = useState<string>();
  const failed = (e: unknown) => {
    setError(errorMessage(e));
    return true;
  };

  const start = useApiMutation(() => securityApi.startTwoStep(password), { onSuccess: (p) => (setPending(p), setError(undefined)), onError: failed });
  const confirm = useApiMutation(() => securityApi.confirmTwoStep(pending?.challenge_id ?? '', code.trim()), {
    success: 'Two-step verification is on',
    onSuccess: (next) => (keep(next), onClose()),
    onError: failed,
  });
  const turnOff = useApiMutation(() => securityApi.turnOffTwoStep(password), {
    success: 'Two-step verification is off',
    onSuccess: (next) => (keep(next), onClose()),
    onError: failed,
  });
  const busy = start.isPending || confirm.isPending || turnOff.isPending;

  const submit = () => {
    if (pending) return code.trim().length === 6 ? confirm.mutate() : setError('Enter the 6-digit code');
    if (!password) return setError('Enter your password');
    if (on) turnOff.mutate();
    else start.mutate();
  };

  if (!security.has_password) {
    return (
      <ConfirmSheet visible={visible} onClose={onClose} title="Two-step verification" confirmLabel="Set a password" onConfirm={onSetPassword} cancelLabel="Not now">
        <Note>Two-step verification protects logging in with a password, and your account doesn’t have one. Google checks it’s you when you log in with Google. Set a password first if you’d like to use both.</Note>
      </ConfirmSheet>
    );
  }

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Two-step verification"
      footer={<SheetButtons onCancel={onClose} label={pending ? 'Turn on' : on ? 'Turn off' : 'Send code'} loading={busy} onPress={submit} />}
    >
      {pending ? (
        <>
          <Note>{`We sent a 6-digit code to ${pending.email}. Enter it to turn two-step verification on.`}</Note>
          <TextField
            label="Code"
            placeholder="6-digit code"
            keyboardType="number-pad"
            maxLength={6}
            autoComplete="one-time-code"
            textContentType="oneTimeCode"
            value={code}
            onChangeText={(v) => (setCode(v), setError(undefined))}
            error={error}
          />
          <Tap
            disabled={busy}
            onPress={() => {
              setCode('');
              start.mutate(undefined, { onSuccess: () => toast('New code sent') });
            }}
            style={styles.resend}
          >
            <AppText variant="body" weight="semibold" color="link">
              Send a new code
            </AppText>
          </Tap>
        </>
      ) : (
        <>
          <Note>
            {on
              ? `It’s on. When you log in to the app with your password, we also ask for a code sent to ${security.email}. Enter your password to turn it off.`
              : `When you log in to the app with your password, we’ll also ask for a 6-digit code sent to ${security.email}, so a stolen password isn’t enough. Logging in with Google or a passkey doesn’t ask for a code. Enter your password and we’ll send a code to check you can get our emails.`}
          </Note>
          <PasswordField label="Password" value={password} onChangeText={(v) => (setPassword(v), setError(undefined))} error={error} />
        </>
      )}
    </Sheet>
  );
}

/** The account's passkeys: add one on this phone, or remove one. */
function PasskeysSheet({ visible, onClose, security }: SheetProps) {
  const keep = useKeepSecurity();
  const toast = useToast();
  // The passkey being removed stays named while its confirmation closes.
  const [target, setTarget] = useState<PasskeyInfo | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [supported] = useState(passkeysSupported);
  const ready = supported && security.passkeys_available;

  const add = useApiMutation(
    async () => {
      const { challenge_id, options } = await securityApi.passkeyOptions();
      const made = await createPasskey(options);
      return made ? securityApi.addPasskey(challenge_id, made, passkeyName()) : null;
    },
    {
      success: (next) => (next ? 'Passkey added' : null),
      onSuccess: (next) => next && keep(next),
      onError: (e) => {
        if (!(e instanceof PasskeyUnavailableError)) return false;
        toast(e.message, 'alert');
        return true;
      },
    },
  );
  const remove = useApiMutation((id: string) => securityApi.removePasskey(id), { success: 'Passkey removed', onSuccess: (next) => (keep(next), setConfirming(false)), onError: () => setConfirming(false) });

  return (
    <>
      <Sheet visible={visible && !confirming} onClose={onClose} title="Passkeys" footer={ready ? <Button label="Add a passkey on this phone" icon="plus" size="md" block loading={add.isPending} onPress={() => add.mutate()} /> : undefined}>
        <Note>A passkey logs you in with Face ID, your fingerprint or your screen lock instead of a password. It’s kept by your phone’s password manager, and it can’t be guessed or phished.</Note>
        {security.passkeys.length ? (
          <View>
            {security.passkeys.map((p) => (
              <View key={p.id} style={styles.row}>
                <Icon name="shieldCheck" size={size.iconMd} />
                <View style={styles.text}>
                  <AppText variant="rowTitle">{p.name}</AppText>
                  <AppText variant="bodySm" color="inkMuted">
                    {`Added ${day(p.created_at)}${p.last_used_at ? ` · Last used ${day(p.last_used_at)}` : ''}`}
                  </AppText>
                </View>
                <Tap onPress={() => (setTarget(p), setConfirming(true))} accessibilityLabel={`Remove ${p.name}`} style={styles.remove}>
                  <AppText variant="bodySm" weight="semibold" color="danger">
                    Remove
                  </AppText>
                </Tap>
              </View>
            ))}
          </View>
        ) : (
          <Note>You haven’t added a passkey yet.</Note>
        )}
        {ready ? null : <Note>{supported ? 'Passkeys aren’t switched on for WHA yet. They’ll be here soon.' : 'Passkeys can’t be added on this device or in this version of the app.'}</Note>}
      </Sheet>
      <ConfirmSheet
        visible={visible && confirming}
        onClose={() => setConfirming(false)}
        title={`Remove ${target?.name ?? 'passkey'}?`}
        message="This passkey will stop logging you in to WHA. It may still be listed in your phone’s password manager, where you can delete it too."
        cancelLabel="Keep it"
        confirmLabel="Remove passkey"
        confirmLoading={remove.isPending}
        onConfirm={() => target && remove.mutate(target.id)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  show: { height: size.touch, paddingHorizontal: spacing.ml, justifyContent: 'center', marginRight: -spacing.md },
  resend: { alignSelf: 'center', minHeight: size.touch, justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, paddingVertical: spacing.xl, borderBottomWidth: size.hairline, borderBottomColor: colors.hairline },
  text: { flex: 1, minWidth: 0, gap: spacing.xxs },
  remove: { height: size.chipMd, paddingHorizontal: spacing.lg, justifyContent: 'center' },
});
