import { useState } from 'react';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { InfoTable } from '@/components/common/InfoTable';
import { AppText, Avatar, Button, Chip, GroupLabel, Header, Screen, Sheet, SheetButtons, Tap, TextField } from '@/components/ui';
import { BIZ_CLIENTS, CLIENT_BGS, CLIENT_FILTERS, CLIENT_TAG, clientHistory, type BizClient } from '@/data/biz';
import { initials } from '@/lib/text';
import { colors, gutter, radius, size, spacing, type ColorToken } from '@/theme';

const STATUS_INK: Record<string, ColorToken> = { Upcoming: 'link', Completed: 'successStrong', 'No-show': 'warningStrong' };

/** Searchable client list with visit history, private notes and add client (BizClients). */
export default function BizClients() {
  const [added, setAdded] = useState<BizClient[]>([]);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('All');
  const [cur, setCur] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', email: '' });

  const all = [...BIZ_CLIENTS, ...added];
  const needle = q.trim().toLowerCase();
  const tag = CLIENT_FILTERS.find((f) => f.label === filter)?.tag;
  const list = all.filter((c) => (!tag || c.tag === tag) && (!needle || `${c.name} ${c.phone} ${c.email}`.toLowerCase().includes(needle)));
  const d = all.find((c) => c.name === cur);
  const okAdd = !!(form.name.trim() && form.phone.trim());
  const save = () => {
    if (!okAdd) return;
    setAdded([...added, { name: form.name.trim(), phone: form.phone.trim(), email: form.email.trim() || '—', fav: '—', visits: 0, spent: 'A$0', last: 'Not yet', since: 'Dec 2026', tag: 'New', noShows: 0 }]);
    setFilter('All');
    setAdding(false);
  };

  return (
    <Screen>
      <Header
        title="Clients"
        large
        border={false}
        right={
          <Button
            label="Add"
            icon="plus"
            variant="outline"
            size="sm"
            onPress={() => {
              setForm({ name: '', phone: '', email: '' });
              setAdding(true);
            }}
          />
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

      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body}>
        <AppText variant="bodySm" color="inkMuted" style={styles.count}>{`${list.length} ${list.length === 1 ? 'client' : 'clients'}`}</AppText>
        {list.map((c, i) => {
          const t = c.tag ? CLIENT_TAG[c.tag] : null;
          return (
            <Tap key={c.name} onPress={() => setCur(c.name)} accessibilityLabel={`${c.name}, ${c.visits} visits, spent ${c.spent}`} style={styles.row}>
              <Avatar initials={initials(c.name)} size={size.touch} background={CLIENT_BGS[i % CLIENT_BGS.length]} />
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
                  {`${c.visits} ${c.visits === 1 ? 'visit' : 'visits'} · last ${c.last.toLowerCase()}`}
                </AppText>
              </View>
              <AppText variant="body" weight="semibold">
                {c.spent}
              </AppText>
            </Tap>
          );
        })}
        {!list.length ? (
          <AppText variant="body" color="inkMuted" align="center" style={styles.none}>
            No clients match. Try another name or filter.
          </AppText>
        ) : null}
      </ScrollView>

      <Sheet
        visible={!!d}
        onClose={() => setCur(null)}
        footer={
          d ? (
            <SheetButtons
              cancelLabel="Call"
              onCancel={() => Linking.openURL(`tel:${d.phone.replace(/\s/g, '')}`)}
              label="Book appointment"
              onPress={() => {
                setCur(null);
                router.navigate({ pathname: '/bookings', params: { add: d.name } });
              }}
            />
          ) : null
        }
      >
        {d ? (
          <>
            <View style={styles.detHead}>
              <Avatar initials={initials(d.name)} size={size.touch + spacing.md} background={colors.surfaceIce} />
              <View style={styles.flex}>
                <AppText variant="title">{d.name}</AppText>
                <AppText variant="bodySm" color="inkMuted">{`Client since ${d.since}`}</AppText>
              </View>
            </View>
            <View style={styles.stats}>
              {[
                ['Visits', String(d.visits)],
                ['Spent', d.spent],
                ['No-shows', String(d.noShows)],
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
                { label: 'Phone', value: d.phone },
                { label: 'Email', value: d.email },
                { label: 'Usually books', value: d.fav },
              ]}
            />
            {d.visits ? (
              <View>
                <GroupLabel>History</GroupLabel>
                {clientHistory(d).map((h) => (
                  <View key={h.when} style={styles.hist}>
                    <View style={styles.flex}>
                      <AppText variant="body" weight="semibold">
                        {h.what}
                      </AppText>
                      <AppText variant="caption" color="inkMuted">
                        {h.when}
                      </AppText>
                    </View>
                    <AppText variant="caption" weight="semibold" color={STATUS_INK[h.status]}>
                      {h.status}
                    </AppText>
                    <AppText variant="body" weight="semibold">
                      {h.amt}
                    </AppText>
                  </View>
                ))}
              </View>
            ) : null}
            <TextField label="Private notes" multiline value={notes[d.name] ?? ''} onChangeText={(v) => setNotes({ ...notes, [d.name]: v })} placeholder="Only your team can see this" />
          </>
        ) : null}
      </Sheet>

      <Sheet visible={adding} onClose={() => setAdding(false)} title="Add client" footer={<SheetButtons onCancel={() => setAdding(false)} label="Save client" disabled={!okAdd} onPress={save} />}>
        <TextField label="Full name" value={form.name} onChangeText={(name) => setForm({ ...form, name })} placeholder="e.g. Jordan Lee" autoCapitalize="words" />
        <TextField label="Mobile" value={form.phone} onChangeText={(phone) => setForm({ ...form, phone })} placeholder="04xx xxx xxx" keyboardType="phone-pad" />
        <TextField label="Email (optional)" value={form.email} onChangeText={(email) => setForm({ ...form, email })} placeholder="name@email.com" keyboardType="email-address" autoCapitalize="none" />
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
