import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Avatar, Button, Header, Screen, ScrollBody, StickyFooter, TextField, useToast } from '@/components/ui';
import { useApp } from '@/store/AppStore';
import { spacing } from '@/theme';

const AVATAR = 88;

/** Personal details form (EditProfile). */
export default function EditProfile() {
  const { user, set } = useApp();
  const toast = useToast();
  const [form, setForm] = useState({ ...user, dob: '14/03/1996', city: 'Canberra, ACT' });
  const field = (k: keyof typeof form) => ({ value: form[k], onChangeText: (v: string) => setForm({ ...form, [k]: v }) });

  const save = () => {
    set({ user: { first: form.first, last: form.last, email: form.email, phone: form.phone } });
    toast('Changes saved');
    router.back();
  };

  return (
    <Screen>
      <Header title="Personal details" large />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollBody padTop={spacing.x4} padBottom={spacing.x10} gap={spacing.x3} keyboardShouldPersistTaps="handled">
          <View style={styles.photo}>
            <Avatar initials={`${form.first[0] ?? ''}${form.last[0] ?? ''}`} size={AVATAR} />
            <Button label="Change photo" variant="secondary" size="xs" />
          </View>
          <View style={styles.row}>
            <TextField label="First name" containerStyle={styles.flex} {...field('first')} />
            <TextField label="Last name" containerStyle={styles.flex} {...field('last')} />
          </View>
          <TextField label="Email" keyboardType="email-address" autoCapitalize="none" hint="Tickets and receipts are sent here." {...field('email')} />
          <TextField label="Mobile" keyboardType="phone-pad" {...field('phone')} />
          <TextField label="Date of birth" hint="Used for age-restricted events only." {...field('dob')} />
          <TextField label="Home city" {...field('city')} />
        </ScrollBody>
        <StickyFooter>
          <Button label="Save changes" block onPress={save} />
        </StickyFooter>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  photo: { alignItems: 'center', gap: spacing.ml, paddingTop: spacing.xs, paddingBottom: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.ml },
});
