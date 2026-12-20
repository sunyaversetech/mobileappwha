import { useState } from 'react';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { canManage, useBiz } from '@/api/hooks/useBiz';
import { useClient, useClients } from '@/api/hooks/useBizClients';
import { InfoTable } from '@/components/common/InfoTable';
import { LoadState } from '@/components/common/LoadState';
import { AppText, Avatar, Button, Chip, GroupLabel, Header, KeyboardScrollView, Screen, Sheet, SheetButtons, Tap, TextField } from '@/components/ui';
import { CLIENT_BGS, CLIENT_FILTERS, CLIENT_TAG, NEW_CLIENT, clientHistory, clientLine, clientSince, clientTag, favouriteService, noShows } from '@/data/biz';
import { aud } from '@/lib/booking';
import { initials, plural } from '@/lib/text';
import { colors, gutter, radius, size, spacing } from '@/theme';

/** Searchable list of everyone with an account who has booked here, with their history; owners and admins (BizClients). */
export default function BizClients() {
  const { role, tz } = useBiz();
  const manage = canManage(role);
  const clientsQ = useClients(manage);
  const [now] = useState(() => new Date());
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('All');
  const [cur, setCur] = useState<string | null>(null);
  const detailQ = useClient(cur);

  const all = (clientsQ.data ?? []).map((c) => ({ ...c, tag: clientTag(c, now) }));
  const needle = q.trim().toLowerCase();
  const tag = CLIENT_FILTERS.find((f) => f.label === filter)?.tag;
  const list = all.filter((c) => (!tag || c.tag === tag) && (!needle || `${c.name} ${c.phone ?? ''} ${c.email ?? ''}`.toLowerCase().includes(needle)));
  const d = all.find((c) => c.user_id === cur);
  const books = detailQ.data?.bookings ?? [];
  const phone = d?.phone ?? detailQ.data?.client.phone_number ?? null;

  return (
    <Screen>
      <Header
        title="Clients"
        large
        border={false}
        right={
          manage ? <Button label="Add" icon="plus" variant="outline" size="sm" onPress={() => router.navigate({ pathname: '/bookings', params: { add: NEW_CLIENT } })} /> : undefined
        }
      >
        <View style={styles.tools}>
          <TextField icon="search" value={q} onChangeText={setQ} placeholder="Search name, phone or email" accessibilityLabel="Search clients" returnKeyType="search" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityLabel="Filter clients" style={styles.bleed} contentContainerStyle={styles.chips}>
            {CLIENT_FILTERS.map((f) => (
              <Chip key={f.label} label={f.label} tone="medium" selected={filter === f.label} onPress={() => setFilter(f.label)} />
            ))}
          </ScrollView>
        </View>
      </Header>

      <KeyboardScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
        <LoadState skeleton="people"
          query={clientsQ}
          style={styles.none}
          empty={{
            when: !manage || !all.length,
            icon: 'smile',
            title: manage ? 'No clients yet' : 'Owners and admins only',
            body: manage ? 'People who book with you in the app show up here.' : 'Ask an owner or admin to look up a client.',
          }}
        >
          <AppText variant="bodySm" color="inkMuted" style={styles.count}>{plural(list.length, 'client')}</AppText>
          {list.map((c, i) => {
            const t = c.tag ? CLIENT_TAG[c.tag] : null;
            const line = clientLine(c, tz, now);
            return (
              <Tap key={c.user_id} onPress={() => setCur(c.user_id)} accessibilityLabel={`${c.name}, ${line}, paid ${aud(c.total_spent)}`} style={styles.row}>
                <Avatar initials={initials(c.name)} image={c.image ?? undefined} size={size.touch} background={CLIENT_BGS[i % CLIENT_BGS.length]} />
                <View style={styles.flex}>
                  <View style={styles.nameRow}>
                    <AppText variant="rowTitle" weight="bold" numberOfLines={1} style={styles.shrink}>
                      {c.name}
                    </AppText>
                    {t ? (
                      <View style={[styles.tag, { backgroundColor: t.bg }]}>
                        <AppText variant="caption" size="eyebrow" weight="semibold" color={t.fg}>
                          {t.label}
                        </AppText>
                      </View>
                    ) : null}
                  </View>
                  <AppText variant="bodySm" color="inkMuted" numberOfLines={1}>
                    {line}
                  </AppText>
                </View>
                <AppText variant="body" weight="semibold">
                  {aud(c.total_spent)}
                </AppText>
              </Tap>
            );
          })}
          {!list.length ? (
            <AppText variant="body" color="inkMuted" align="center" style={styles.none}>
              No clients match. Try another name or filter.
            </AppText>
          ) : null}
        </LoadState>
      </KeyboardScrollView>

      <Sheet
        visible={!!d}
        onClose={() => setCur(null)}
        footer={
          d ? (
            <SheetButtons
              cancelLabel="Call"
              cancelDisabled={!phone}
              onCancel={() => phone && Linking.openURL(`tel:${phone.replace(/\s/g, '')}`)}
              label="Book appointment"
              onPress={() => {
                setCur(null);
                router.navigate({ pathname: '/bookings', params: { add: d.name, cid: d.user_id } });
              }}
            />
          ) : null
        }
      >
        {d ? (
          <>
            <View style={styles.detHead}>
              <Avatar initials={initials(d.name)} image={d.image ?? undefined} size={size.touch + spacing.md} background={colors.surfaceIce} />
              <View style={styles.flex}>
                <AppText variant="title">{d.name}</AppText>
                <AppText variant="bodySm" color="inkMuted">{`Client since ${clientSince(d.first_booking_at)}`}</AppText>
              </View>
            </View>
            <View style={styles.stats}>
              {[
                ['Bookings', String(d.bookings_count)],
                ['Paid in app', aud(d.total_spent)],
                ['No-shows', detailQ.data ? String(noShows(books)) : '—'],
              ].map(([k, v]) => (
                <View key={k} style={styles.stat}>
                  <AppText variant="cardTitle">{v}</AppText>
                  <AppText variant="caption" color="inkMuted">
                    {k}
                  </AppText>
                </View>
              ))}
            </View>
            <InfoTable
              plain
              rows={[
                { label: 'Phone', value: phone ?? '—' },
                { label: 'Email', value: d.email ?? '—' },
                { label: 'Usually books', value: detailQ.data ? favouriteService(books) : '—' },
              ]}
            />
            <LoadState skeleton="list" skeletonCount={3} query={detailQ} empty={{ when: !books.length, title: 'No bookings to show' }}>
              <View>
                <GroupLabel>History</GroupLabel>
                {clientHistory(books, tz).map((h) => (
                  <View key={h.id} style={styles.hist}>
                    <View style={styles.flex}>
                      <AppText variant="body" weight="semibold">
                        {h.what}
                      </AppText>
                      <AppText variant="caption" color="inkMuted">
                        {h.when}
                      </AppText>
                    </View>
                    <AppText variant="caption" weight="semibold" color={h.ink}>
                      {h.status}
                    </AppText>
                    <AppText variant="body" weight="semibold">
                      {h.amt}
                    </AppText>
                  </View>
                ))}
              </View>
            </LoadState>
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0, gap: spacing.xxs },
  shrink: { flexShrink: 1 },
  tools: { gap: spacing.ml, marginTop: spacing.sm },
  bleed: { marginHorizontal: -gutter, flexGrow: 0 },
  chips: { paddingHorizontal: gutter, gap: spacing.md },
  body: { paddingHorizontal: gutter, paddingBottom: spacing.x9 },
  count: { paddingTop: spacing.sm, paddingBottom: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md, borderBottomWidth: size.hairline, borderBottomColor: colors.hairline },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  tag: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xxs, borderRadius: radius.ml },
  none: { marginTop: spacing.x5 },
  detHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  stats: { flexDirection: 'row', gap: spacing.md },
  stat: { flex: 1, borderRadius: radius.x2, backgroundColor: colors.surfaceSoft, paddingVertical: spacing.ml, paddingHorizontal: spacing.md, gap: spacing.xxs },
  hist: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.ml, borderBottomWidth: size.hairline, borderBottomColor: colors.hairline },
});
