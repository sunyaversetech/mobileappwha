import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import * as ExpoLocation from 'expo-location';
import { NEAR_ME } from '@/api/hooks/useWhatsOn';
import { MapPreview } from '@/components/common/MapPreview';
import { AppText, GroupLabel, Header, Icon, IconButton, Screen, ScrollBody, Tap, useToast } from '@/components/ui';
import { CITIES } from '@/data/feed';
import { useApp } from '@/store/AppStore';
import { colors, radius, shadows, size, spacing } from '@/theme';

const MAP_SMALL = 150;
const MAP_BIG = 440;

/** Choose location — full page opened from the Explore city button. */
export default function Location() {
  const { city, set, exploreTab } = useApp();
  const [big, setBig] = useState(false);
  const [locating, setLocating] = useState(false);
  const toast = useToast();
  const gps = city === NEAR_ME;
  const pick = (name: string) => {
    set({ city: name });
    router.back();
  };
  const useGps = async () => {
    setLocating(true);
    try {
      const perm = await ExpoLocation.requestForegroundPermissionsAsync();
      if (!perm.granted) {
        toast('Allow location access in Settings to see what’s near you', 'info');
        return;
      }
      const pos = (await ExpoLocation.getLastKnownPositionAsync()) ?? (await ExpoLocation.getCurrentPositionAsync({ accuracy: ExpoLocation.Accuracy.Balanced }));
      set({ city: NEAR_ME, coords: { lat: pos.coords.latitude, lng: pos.coords.longitude } });
      router.back();
    } catch {
      toast('Couldn’t find your location. Pick a city instead.', 'alert');
    } finally {
      setLocating(false);
    }
  };

  return (
    <Screen background={colors.surfaceSoft}>
      <Header title="Choose location" />
      <ScrollBody padTop={spacing.x2} padBottom={spacing.x10} gap={spacing.x4}>
        <Tap onPress={useGps} disabled={locating} style={[styles.gps, gps && styles.gpsOn]}>
          <View style={styles.gpsIcon}>
            <Icon name="crosshair" size={size.icon} color="link" />
          </View>
          <View style={styles.flex}>
            <AppText variant="rowTitle">Use my current location</AppText>
            <AppText variant="bodySm" color="inkSoft">
              {locating ? 'Finding you…' : 'Show what’s closest to you right now'}
            </AppText>
          </View>
          {gps ? <Icon name="check" size={size.iconMd} strokeWidth={2.6} /> : null}
        </Tap>

        <View style={styles.mapCard}>
          <MapPreview height={big ? MAP_BIG : MAP_SMALL}>
            <IconButton icon={big ? 'shrink' : 'expand'} tone="white" square size={size.chip} iconSize={size.icon} accessibilityLabel={big ? 'Shrink map' : 'Expand map'} onPress={() => setBig(!big)} style={styles.mapBtn} />
            <View style={styles.zoom}>
              <IconButton icon="plus" tone="white" square size={size.chip} iconSize={size.iconSm + 2} strokeWidth={2.6} accessibilityLabel="Zoom in" style={styles.zoomBtn} />
              <IconButton icon="minus" tone="white" square size={size.chip} iconSize={size.iconSm + 2} strokeWidth={2.6} accessibilityLabel="Zoom out" />
            </View>
            <View style={styles.dragHint}>
              <Icon name="move" size={size.iconSm} color="inkSoft" />
              <AppText variant="caption" weight="semibold" color="inkSoft">
                Drag map to move the pin
              </AppText>
            </View>
          </MapPreview>
          <View style={styles.mapText}>
            <AppText variant="rowTitle">{gps ? 'Near your current location' : `${city} city centre`}</AppText>
            <AppText variant="bodySm" color="inkMuted">
              {`Showing the nearest ${exploreTab === 'services' ? 'services' : 'events'} to this point first`}
            </AppText>
          </View>
        </View>

        <View>
          <GroupLabel style={styles.label}>CITIES</GroupLabel>
          <View style={styles.grid}>
            {CITIES.map((c) => {
              const on = c.name === city;
              return (
                <Tap key={c.name} onPress={() => pick(c.name)} style={[styles.city, on && styles.cityOn]}>
                  <View>
                    <AppText variant="rowTitleLg" weight="medium">
                      {c.name}
                    </AppText>
                    <AppText variant="bodySm" color="inkMuted">
                      {c.state}
                    </AppText>
                  </View>
                  {on ? <Icon name="check" size={size.iconMd} strokeWidth={2.6} /> : null}
                </Tap>
              );
            })}
          </View>
        </View>
      </ScrollBody>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gps: { minHeight: size.thumbLg, borderRadius: radius.x3, flexDirection: 'row', alignItems: 'center', gap: spacing.lg, paddingVertical: spacing.ml, paddingHorizontal: spacing.x2, backgroundColor: colors.surfaceSelected, borderWidth: size.hairline, borderColor: colors.surfaceIce },
  gpsOn: { borderWidth: size.border, borderColor: colors.ink },
  gpsIcon: { width: size.avatarSm, height: size.avatarSm, borderRadius: size.avatarSm / 2, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  mapCard: { backgroundColor: colors.surface, borderWidth: size.hairline, borderColor: colors.hairline, borderRadius: radius.x4, overflow: 'hidden' },
  mapBtn: { position: 'absolute', top: spacing.ml, right: spacing.ml, borderWidth: size.hairline, borderColor: colors.border, ...shadows.soft },
  zoom: { position: 'absolute', top: 58, right: spacing.ml, borderRadius: radius.xl, overflow: 'hidden', borderWidth: size.hairline, borderColor: colors.border, ...shadows.soft },
  zoomBtn: { borderBottomWidth: size.hairline, borderBottomColor: colors.border, borderRadius: 0 },
  dragHint: { position: 'absolute', left: spacing.ml, bottom: spacing.ml, height: size.chipXs, paddingHorizontal: spacing.ml, borderRadius: size.chipXs / 2, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  mapText: { paddingTop: spacing.xl, paddingHorizontal: spacing.x2, paddingBottom: spacing.x2, gap: spacing.xxs },
  label: { marginBottom: spacing.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  city: {
    width: '48.8%',
    minHeight: 60,
    borderRadius: radius.x3,
    paddingVertical: spacing.ml,
    paddingLeft: spacing.xl,
    paddingRight: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: size.hairline,
    borderColor: colors.hairline,
  },
  cityOn: { backgroundColor: colors.surfaceSelected, borderWidth: size.border, borderColor: colors.ink },
});
