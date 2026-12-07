import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Artwork } from '@/components/common/Artwork';
import { AppText, Button, ConfirmSheet, EmptyState, Header, IconButton, Screen, ScrollBody, Tap, UnderlineTabs } from '@/components/ui';
import { catalog, fmtDay, fmtTime, groupIcon, metaSuburb, priceLabel, type CatalogItem } from '@/data/catalog';
import { openItem } from '@/lib/nav';
import { useApp } from '@/store/AppStore';
import { colors, radius, size, spacing } from '@/theme';

const THUMB = 96;

const lines = (it: CatalogItem) =>
  it.ev
    ? { when: `${fmtDay(it.start)} · ${fmtTime(it.start)}`, meta: it.place.split(', ')[0] }
    : { when: it.type, meta: `★ ${it.rating} · ${it.mobile ? 'Comes to you' : metaSuburb(it.meta)}` };

/** Saved events and services. */
export default function Saved() {
  const { saved, toggleSaved } = useApp();
  const [tab, setTab] = useState<'ev' | 'sv'>('ev');
  const [ask, setAsk] = useState<CatalogItem | null>(null);
  const ev = tab === 'ev';
  const list = catalog.filter((it) => saved[it.id] && it.ev === ev);
  const n = list.length;

  return (
    <Screen>
      <Header title="Saved" large>
        <UnderlineTabs
          items={[
            { key: 'ev', label: 'Events' },
            { key: 'sv', label: 'Services' },
          ]}
          value={tab}
          onChange={setTab}
          style={styles.tabs}
        />
      </Header>
      <ScrollBody gap={spacing.x5}>
        <AppText variant="bodySm" color="inkMuted">
          {`${n} saved ${ev ? (n === 1 ? 'event' : 'events') : n === 1 ? 'service' : 'services'}`}
        </AppText>
        {list.map((it) => {
          const l = lines(it);
          return (
            <View key={it.id} style={styles.row}>
              <Artwork img={it.img} focusY={it.focusY} icon={groupIcon[it.group] ?? 'sparkle'} iconSize={size.iconXl} radius={radius.x4} width={THUMB} height={THUMB} />
              <Tap onPress={() => openItem(it)} style={styles.text}>
                <AppText variant="caption" weight="semibold" color="inkMuted">
                  {l.when}
                </AppText>
                <AppText variant="railTitle">{it.title}</AppText>
                <AppText variant="bodySm" color="inkMuted">
                  {l.meta}
                </AppText>
                <AppText variant="body" weight="semibold">
                  {priceLabel(it)}
                </AppText>
              </Tap>
              <IconButton icon="heart" iconSize={size.iconLg} fill={colors.ink} accessibilityLabel={`Remove ${it.title} from saved`} onPress={() => setAsk(it)} />
            </View>
          );
        })}
        {n === 0 ? (
          <EmptyState
            icon="heart"
            title="Nothing saved yet"
            message="Tap the heart on anything you like and it’ll wait for you here."
            action={<Button label="Explore" size="sm" onPress={() => router.navigate('/explore')} />}
          />
        ) : null}
      </ScrollBody>
      <ConfirmSheet
        visible={!!ask}
        onClose={() => setAsk(null)}
        title="Remove from saved?"
        message={`“${ask?.title ?? ''}” will be removed from your saved list.`}
        confirmLabel="Remove"
        onConfirm={() => {
          if (ask) toggleSaved(ask.id);
          setAsk(null);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  tabs: { marginTop: spacing.xs, marginBottom: -spacing.ml },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xl },
  text: { flex: 1, minWidth: 0, gap: spacing.xs },
});
