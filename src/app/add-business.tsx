import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { ApiError } from '@/api/errors';
import { useApiMutation } from '@/api/hooks/useApiMutation';
import { bizApi, type NewBusiness } from '@/api/services/biz';
import { AddressPicker } from '@/components/common/AddressPicker';
import { AppText, Button, Chip, Header, Icon, IconButton, Screen, ScrollBody, StepBars, StickyFooter, Tap, TextField } from '@/components/ui';
import { BIZ_CATEGORIES, BIZ_CITIES, BIZ_MODES } from '@/data/biz';
import type { Place } from '@/lib/places';
import { useApp } from '@/store/AppStore';
import { useAuth } from '@/store/AuthStore';
import { colors, radius, shadows, size, spacing } from '@/theme';

const STEPS = ['Business info', 'Category'];
const CAT_MIN_H = 104;
/** The backend takes 1 to 5 categories. */
const MAX_CATS = 5;

/** Two quick steps to create a business: name and where, then categories (AddBusiness). */
export default function AddBusiness() {
  const { status } = useAuth();
  // A business belongs to an account: log in first, then come back here.
  if (status === 'signedOut') return <Redirect href={{ pathname: '/auth', params: { next: '/add-business' } }} />;
  return <AddBusinessSteps />;
}

function AddBusinessSteps() {
  const { set } = useApp();
  const { reload, setActiveBusiness } = useAuth();
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [mode, setMode] = useState<NewBusiness['mode']>('venue');
  // Only an address picked from the suggestions, with its pin.
  const [place, setPlace] = useState<Place | null>(null);
  // The page doesn't scroll while a finger is on the map.
  const [onMap, setOnMap] = useState(false);
  const [city, setCity] = useState<string | null>(null);
  const [cityTxt, setCityTxt] = useState('');
  const [cats, setCats] = useState<string[]>([]);
  const [otherTxt, setOtherTxt] = useState('');

  const venue = mode === 'venue';
  const where = venue ? (place?.label ?? '') : city === 'Other' ? cityTxt.trim() : (city ?? '');
  const otherOn = cats.includes('Other');
  const ok1 = !!name.trim() && !!where;
  const ok2 = cats.length > 0 && cats.length <= MAX_CATS && (!otherOn || !!otherTxt.trim());
  const close = () => (router.canGoBack() ? router.back() : router.replace('/profile'));

  const create = useApiMutation(
    () =>
      bizApi.create({
        name: name.trim(),
        mode,
        ...(venue && place ? { address: place.label, latitude: place.lat, longitude: place.lng } : { city: where }),
        categories: cats.map((c) => (c === 'Other' ? otherTxt.trim() : c)),
      }),
    {
      onSuccess: async ({ business }) => {
        // Only a person's first business becomes active on its own.
        await setActiveBusiness(business.id).catch(() => reload());
        set({ account: 'business' });
        if (router.canDismiss()) router.dismissAll();
        router.replace('/home');
      },
      onError: (e) => {
        if (e instanceof ApiError && (e.meta?.field === 'name' || e.meta?.field === 'address' || e.meta?.field === 'city')) setStep(1);
        return false;
      },
    },
  );

  return (
    <Screen>
      <Header
        title="Add a business"
        onBack={step === 2 ? () => setStep(1) : close}
        right={<IconButton icon="close" accessibilityLabel="Close" onPress={close} style={styles.close} />}
      >
        <View style={styles.progress}>
          <StepBars count={STEPS.length} current={step} />
          <AppText variant="bodySm" weight="semibold" color="inkMuted">{`Step ${step} of ${STEPS.length} · ${STEPS[step - 1]}`}</AppText>
        </View>
      </Header>

      <>
        <ScrollBody padTop={spacing.x4} padBottom={spacing.x6} gap={spacing.x2} scrollEnabled={!onMap}>
          {step === 1 ? (
            <>
              <View style={styles.intro}>
                <AppText variant="pageTitle" lineHeight={30}>
                  Tell us about your business
                </AppText>
                <AppText variant="body" color="inkMuted" lineHeight={21}>
                  Just the basics for now. You’ll add the rest from your business dashboard.
                </AppText>
              </View>
              <TextField label="Business name" value={name} onChangeText={setName} placeholder="e.g. Lumen Photography" autoComplete="organization" />
              <View style={styles.group}>
                <AppText variant="body" weight="semibold">
                  Where do customers find you?
                </AppText>
                <View accessibilityRole="radiogroup" style={styles.modes}>
                  {BIZ_MODES.map((m) => {
                    const on = mode === m.key;
                    return (
                      <Tap key={m.key} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => setMode(m.key)} style={[styles.mode, on && styles.modeOn]}>
                        <Icon name={m.icon} size={size.iconLg + 2} strokeWidth={2} />
                        <AppText variant="rowTitle" weight="bold">
                          {m.title}
                        </AppText>
                        <AppText variant="caption" color="inkMuted">
                          {m.sub}
                        </AppText>
                      </Tap>
                    );
                  })}
                </View>
              </View>
              {venue ? (
                <AddressPicker label="Business address" value={place} onChange={setPlace} onMapTouch={setOnMap} />
              ) : (
                <View style={styles.group}>
                  <AppText variant="body" weight="semibold">
                    City you work in
                  </AppText>
                  <View accessibilityRole="radiogroup" style={styles.wrap}>
                    {BIZ_CITIES.map((c) => (
                      <Chip key={c} label={c} tone="medium" selected={city === c} onPress={() => setCity(c)} />
                    ))}
                  </View>
                  {city === 'Other' ? <TextField value={cityTxt} onChangeText={setCityTxt} accessibilityLabel="Your city or area" placeholder="Type your city or area" /> : null}
                </View>
              )}
            </>
          ) : (
            <>
              <View style={styles.intro}>
                <AppText variant="pageTitle" lineHeight={30}>
                  What kind of business is it?
                </AppText>
                <AppText variant="body" color="inkMuted" lineHeight={21}>
                  Pick up to five that fit. This helps people find you.
                </AppText>
              </View>
              <View style={styles.cats}>
                {BIZ_CATEGORIES.map((c) => {
                  const on = cats.includes(c.label);
                  return (
                    <Tap
                      key={c.label}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: on }}
                      onPress={() => setCats(on ? cats.filter((x) => x !== c.label) : cats.length < MAX_CATS ? [...cats, c.label] : cats)}
                      style={[styles.cat, on && styles.catOn]}
                    >
                      <View style={[styles.catIcon, on && styles.catIconOn]}>
                        <Icon name={c.icon} size={size.iconLg} color={on ? 'inkOnDark' : 'ink'} strokeWidth={1.9} />
                      </View>
                      <AppText variant="caption" weight="semibold" align="center" lineHeight={15}>
                        {c.label}
                      </AppText>
                    </Tap>
                  );
                })}
              </View>
              {otherOn ? <TextField label="Your category" value={otherTxt} onChangeText={setOtherTxt} placeholder="e.g. Tattoo studio" /> : null}
            </>
          )}
        </ScrollBody>
      </>

      <StickyFooter>
        {step === 1 ? (
          <Button label="Continue" size="md" block flex disabled={!ok1} onPress={() => setStep(2)} />
        ) : (
          <Button label="Create business" size="md" block flex disabled={!ok2} loading={create.isPending} onPress={() => create.mutate()} />
        )}
      </StickyFooter>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  close: { marginRight: -spacing.ml },
  progress: { gap: spacing.md, paddingTop: spacing.xs },
  intro: { gap: spacing.sm },
  group: { gap: spacing.md },
  modes: { flexDirection: 'row', gap: spacing.ml },
  mode: {
    flex: 1,
    borderRadius: radius.x4,
    borderWidth: size.borderBold,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: spacing.xl,
    gap: spacing.xs,
  },
  modeOn: { borderColor: colors.primary, ...shadows.soft },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  cats: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.ml },
  cat: {
    width: '31%',
    flexGrow: 1,
    minHeight: CAT_MIN_H,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.x4,
    borderWidth: size.borderBold,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  catOn: { borderColor: colors.primary },
  catIcon: { width: size.touch, height: size.touch, borderRadius: size.touch / 2, backgroundColor: colors.surfaceSelected, alignItems: 'center', justifyContent: 'center' },
  catIconOn: { backgroundColor: colors.primary },
});
