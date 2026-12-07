import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AppText, Avatar, Button, CheckRow, Icon, Tap, TextField } from '@/components/ui';
import { useApp } from '@/store/AppStore';
import { colors, radius, size, spacing } from '@/theme';

export type ContactDetailsProps = {
  signedIn: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  /** `checkout` = tickets (confirm email, save-details opt-in); `register` = free registration. */
  variant?: 'checkout' | 'register';
  saveDetails?: boolean;
  onSaveDetails?: (v: boolean) => void;
};

/** Signed-in contact card, or a sign-in prompt plus guest form (Checkout, Register). */
export function ContactDetails({ signedIn, onSignIn, onSignOut, variant = 'checkout', saveDetails = true, onSaveDetails }: ContactDetailsProps) {
  const { user } = useApp();
  const checkout = variant === 'checkout';

  if (signedIn) {
    return (
      <View style={styles.card}>
        <View style={styles.head}>
          <AppText variant="cardTitle">{checkout ? 'Contact' : 'Your details'}</AppText>
          <View style={styles.filled}>
            <Icon name="check" size={size.iconSm + 2} color="successStrong" strokeWidth={2.6} />
            <AppText variant="caption" weight="semibold" color="successStrong">
              {checkout ? 'Filled from your account' : 'From your account'}
            </AppText>
          </View>
        </View>
        <View style={styles.person}>
          <Avatar initials={`${user.first[0]}${user.last[0]}`} size={size.avatar} color={colors.link} />
          <View style={styles.flex}>
            <AppText variant="rowTitleLg">{`${user.first} ${user.last}`}</AppText>
            {checkout ? (
              <>
                <AppText variant="body" color="inkMuted">
                  {user.email}
                </AppText>
                <AppText variant="body" color="inkMuted">
                  {user.phone}
                </AppText>
              </>
            ) : (
              <AppText variant="body" color="inkMuted">{`${user.email} · ${user.phone}`}</AppText>
            )}
          </View>
          {checkout ? <Button label="Edit" variant="outline" size="sm" onPress={() => router.push('/edit-profile')} /> : null}
        </View>
        <View style={styles.foot}>
          <AppText variant="bodySm" color="inkMuted" style={styles.flex}>
            {checkout ? 'Tickets and receipt go to this email.' : 'Your ticket goes to this account.'}
          </AppText>
          <Tap onPress={onSignOut} style={styles.notYou}>
            <AppText variant="bodySm" weight="semibold" color="link">
              Not you?
            </AppText>
          </Tap>
        </View>
      </View>
    );
  }

  return (
    <>
      <View style={styles.signIn}>
        <View style={styles.flex}>
          <AppText variant="rowTitle">Have an account?</AppText>
          <AppText variant="bodySm" color="inkSoft">
            {checkout ? 'Sign in to fill this in for you and keep tickets in the app.' : 'Sign in and we’ll fill this in for you.'}
          </AppText>
        </View>
        <Button label="Sign in" size="sm" onPress={onSignIn} />
      </View>
      {checkout ? (
        <View style={styles.or}>
          <View style={styles.rule} />
          <AppText variant="caption" weight="semibold" color="inkFaint">
            OR CONTINUE AS GUEST
          </AppText>
          <View style={styles.rule} />
        </View>
      ) : null}
      <View style={styles.card}>
        <AppText variant="cardTitle">Guest details</AppText>
        <View style={styles.names}>
          <TextField label="First name" placeholder="First name" containerStyle={styles.flex} autoComplete="given-name" />
          <TextField label="Last name" placeholder="Last name" containerStyle={styles.flex} autoComplete="family-name" />
        </View>
        <TextField label="Email" placeholder="name@email.com" keyboardType="email-address" autoCapitalize="none" hint={checkout ? 'We’ll send your e-tickets and receipt here.' : 'We’ll email your ticket here.'} />
        {checkout ? <TextField label="Confirm email" placeholder="Re-enter your email" keyboardType="email-address" autoCapitalize="none" /> : null}
        <TextField label="Mobile" placeholder="04xx xxx xxx" keyboardType="phone-pad" hint={checkout ? 'Only used if there’s a change to the event.' : undefined} />
        {checkout ? (
          <CheckRow checked={saveDetails} onChange={(v) => onSaveDetails?.(v)} style={styles.save}>
            <AppText variant="body" weight="bold">
              Save my details for next time.
            </AppText>{' '}
            Create a free WHA account with this email after checkout.
          </CheckRow>
        ) : null}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  card: { backgroundColor: colors.surface, borderWidth: size.hairline, borderColor: colors.hairline, borderRadius: radius.x4, padding: spacing.x2, gap: spacing.xl },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  filled: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  person: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  foot: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, paddingTop: spacing.lg, borderTopWidth: size.hairline, borderTopColor: colors.hairline },
  notYou: { minHeight: size.chipMd, justifyContent: 'center' },
  signIn: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, padding: spacing.x2, borderRadius: radius.x4, backgroundColor: colors.surfaceSelected, borderWidth: size.hairline, borderColor: colors.surfaceIce },
  or: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  rule: { flex: 1, height: size.hairline, backgroundColor: colors.border },
  names: { flexDirection: 'row', gap: spacing.ml },
  save: { paddingTop: spacing.lg, borderTopWidth: size.hairline, borderTopColor: colors.hairline },
});
