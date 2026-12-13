import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { useApiMutation } from '@/api/hooks/useApiMutation';
import { savedKeys, useSavedEvents } from '@/api/hooks/useSaved';
import { favoritesApi } from '@/api/services/favorites';
import type { ImageSource } from '@/assets/images';
import { Artwork } from '@/components/common/Artwork';
import { LoadState } from '@/components/common/LoadState';
import { AppText, Button, ConfirmSheet, EmptyState, Header, IconButton, Screen, ScrollBody, Tap, UnderlineTabs } from '@/components/ui';
import { toEventInfo } from '@/data/events';
import { usePullRefresh } from '@/lib/usePullRefresh';
import { useApp } from '@/store/AppStore';
import { colors, radius, size, spacing, type IconName } from '@/theme';

const THUMB = 96;

type Row = { id: string; event: boolean; title: string; when: string; meta: string; price: string; img?: ImageSource | null; focusY?: number; icon: IconName; href: Href };

/** Saved events (on your account) and businesses (on this device). */
export default function Saved() {
  const { saved, places, setSaved, signedIn } = useApp();
  const events = useSavedEvents();
  const refresh = usePullRefresh(events);
  const [tab, setTab] = useState<'ev' | 'sv'>('ev');
  const [ask, setAsk] = useState<Row | null>(null);
  const ev = tab === 'ev';

  const eventRows: Row[] = (events.data ?? [])
    .filter((e) => saved[e._id] !== false)
    .map((e) => {
      const info = toEventInfo(e);
      return { id: e._id, event: true, title: info.ev.title, when: info.shortDate, meta: info.venue, price: info.priceLabel, img: info.ev.img, focusY: info.ev.focusY, icon: info.ev.icon, href: `/event/${info.ev.key}` };
    });
  const placeRows: Row[] = Object.values(places)
    .reverse()
    .map((p) => ({ id: p.id, event: false, title: p.title, when: p.kind, meta: p.meta, price: '', img: p.img, focusY: p.focusY, icon: p.icon, href: { pathname: '/provider/[id]', params: { id: p.id, from: 'saved' } } }));
  const list = ev ? eventRows : placeRows;
  const n = list.length;

  const unsaveEvent = useApiMutation((id: string) => favoritesApi.toggle(id, 'Event'), { invalidate: [savedKeys.all] });
  const remove = (r: Row) => {
    setSaved(r.id, false);
    if (r.event) unsaveEvent.mutate(r.id, { onError: () => setSaved(r.id, true) });
  };

  const rows = (
    <>
      <AppText variant="bodySm" color="inkMuted">
        {`${n} saved ${ev ? (n === 1 ? 'event' : 'events') : n === 1 ? 'service' : 'services'}`}
      </AppText>
      {list.map((it) => (
        <View key={it.id} style={styles.row}>
          <Artwork img={it.img} focusY={it.focusY} icon={it.icon} iconSize={size.iconXl} radius={radius.x4} width={THUMB} height={THUMB} />
          <Tap onPress={() => router.push(it.href)} style={styles.text}>
            <AppText variant="caption" weight="semibold" color="inkMuted">
              {it.when}
            </AppText>
            <AppText variant="railTitle">{it.title}</AppText>
            <AppText variant="bodySm" color="inkMuted">
              {it.meta}
            </AppText>
            {it.price ? (
              <AppText variant="body" weight="semibold">
                {it.price}
              </AppText>
            ) : null}
          </Tap>
          <IconButton icon="heart" iconSize={size.iconLg} fill={colors.ink} accessibilityLabel={`Remove ${it.title} from saved`} onPress={() => setAsk(it)} />
        </View>
      ))}
      {n === 0 ? (
        <EmptyState
          icon="heart"
          title="Nothing saved yet"
          message={ev && !signedIn ? 'Log in to keep the events you save on your account.' : 'Tap the heart on anything you like and it’ll wait for you here.'}
          action={ev && !signedIn ? <Button label="Log in" size="sm" onPress={() => router.push('/auth')} /> : <Button label="Explore" size="sm" onPress={() => router.navigate('/explore')} />}
        />
      ) : null}
    </>
  );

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
      <ScrollBody gap={spacing.x5} refreshControl={ev && signedIn ? refresh : undefined}>
        {ev ? <LoadState query={events}>{rows}</LoadState> : rows}
      </ScrollBody>
      <ConfirmSheet
        visible={!!ask}
        onClose={() => setAsk(null)}
        title="Remove from saved?"
        message={`“${ask?.title ?? ''}” will be removed from your saved list.`}
        confirmLabel="Remove"
        onConfirm={() => {
          if (ask) remove(ask);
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
