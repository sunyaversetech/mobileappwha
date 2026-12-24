import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { errorMessage } from '@/api/errors';
import { meApi } from '@/api/services/auth';
import { Avatar, Button, Header, Screen, ScrollBody, StickyFooter, TextField, useToast } from '@/components/ui';
import { LoadScreen } from '@/components/common/LoadState';
import { useApp } from '@/store/AppStore';
import { useAuth } from '@/store/AuthStore';
import { usePickImage } from '@/lib/pickImage';
import { spacing } from '@/theme';

const AVATAR = 88;

/** Personal details form (EditProfile). Saves name and mobile to the account. */
export default function EditProfile() {
  const { user: account, reload } = useAuth();
  // After an offline launch the account isn't loaded yet: an empty form would save blanks over it.
  if (!account) return <LoadScreen title="Personal details" skeleton="form" query={{ isPending: true, isError: false, error: null, fetchStatus: 'fetching', refetch: reload }} />;
  return <ProfileForm />;
}

function ProfileForm() {
  const { user } = useApp();
  const { updateProfile, reload, user: account } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ first: user.first, last: user.last, phone: user.phone });
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const field = (k: keyof typeof form) => ({ value: form[k], onChangeText: (v: string) => setForm({ ...form, [k]: v }) });

  const { picking, pick } = usePickImage();
  const changePhoto = async () => {
    const img = await pick({ square: true });
    if (!img) return;
    setUploading(true);
    try {
      await meApi.uploadPhoto(img);
      await reload();
      toast('Photo updated');
    } catch (e) {
      toast(errorMessage(e), 'alert');
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    if (!form.first.trim()) return setError('Enter your first name');
    setBusy(true);
    try {
      await updateProfile({ first_name: form.first.trim(), last_name: form.last.trim(), phone_number: form.phone.trim() });
      toast('Changes saved');
      router.back();
    } catch (e) {
      toast(errorMessage(e), 'alert');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Header title="Personal details" large />
      <>
        <ScrollBody padTop={spacing.x4} padBottom={spacing.x10} gap={spacing.x3} keyboardShouldPersistTaps="handled">
          <View style={styles.photo}>
            <Avatar initials={`${form.first[0] ?? ''}${form.last[0] ?? ''}`.toUpperCase()} image={account?.image} size={AVATAR} />
            <Button label="Change photo" variant="secondary" size="xs" loading={picking || uploading} onPress={changePhoto} />
          </View>
          <View style={styles.row}>
            <TextField label="First name" containerStyle={styles.flex} error={error} {...field('first')} onChangeText={(v) => (setError(undefined), setForm({ ...form, first: v }))} />
            <TextField label="Last name" containerStyle={styles.flex} {...field('last')} />
          </View>
          <TextField label="Email" value={user.email} editable={false} hint="Tickets and receipts are sent here." />
          <TextField label="Mobile" keyboardType="phone-pad" {...field('phone')} />
          {account?.city_name ? <TextField label="Home city" value={account.city_name} editable={false} /> : null}
        </ScrollBody>
        <StickyFooter>
          <Button label="Save changes" block loading={busy} onPress={save} />
        </StickyFooter>
      </>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  photo: { alignItems: 'center', gap: spacing.ml, paddingTop: spacing.xs, paddingBottom: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.ml },
});
