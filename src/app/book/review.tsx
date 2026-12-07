import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Artwork } from '@/components/common/Artwork';
import { BookingHeader, SlotExpired } from '@/components/common/BookingFlow';
import { TileRow } from '@/components/common/TileRow';
import { AppText, Button, Icon, Pill, Radio, Screen, ScrollBody, Sheet, StickyFooter, Tap, TextField } from '@/components/ui';
import { SAVED_ADDRESSES } from '@/data/providers';
import { aud, bookingInfo } from '@/lib/booking';
import { useApp } from '@/store/AppStore';
import { colors, radius, size, spacing } from '@/theme';

const THUMB = 56;

/** Step 4 of 5: when, where, what you're booking, notes and the cancellation policy (BookReview). */
export default function BookReview() {
  const { booking, setBooking, user } = useApp();
  const b = bookingInfo(booking);
  const [addrOpen, setAddrOpen] = useState(false);
  const [note, setNote] = useState(booking.note ?? '');
  const start = booking.time ?? '';

  const next = () => {
    setBooking({ note: note.trim() || undefined });
    router.push('/book/pay');
  };

  return (
    <Screen>
      <BookingHeader title="Review booking" step={4} hold />
      <ScrollBody padTop={spacing.x2} padBottom={spacing.x6} gap={spacing.x3}>
        <SlotExpired />

        <View style={styles.card}>
          <View style={styles.biz}>
            <Artwork img={b.p.img} focusY={b.p.focusY} icon="building" iconSize={size.iconLg} radius={radius.xl} width={THUMB} height={THUMB} />
            <View style={styles.flex}>
              <AppText variant="rowTitleLg" weight="bold">
                {b.p.name}
              </AppText>
              <View style={styles.rating}>
                <AppText variant="bodySm" weight="bold">
                  {b.p.rating}
                </AppText>
                <Icon name="starFilled" size={size.iconSm} color={colors.wattle} fill={colors.wattle} />
                <AppText variant="bodySm" color="inkMuted" numberOfLines={1} style={styles.shrink}>
                  {`(${b.p.reviews}) · ${b.p.mode === 'mobile' ? 'Comes to you' : b.p.place.sub}`}
                </AppText>
              </View>
            </View>
          </View>
          <View style={styles.row}>
            <Icon name="calendar" size={size.iconMd} />
            <View style={styles.flex}>
              <AppText variant="rowTitle">{b.when}</AppText>
              <AppText variant="bodySm" color="inkMuted">
                {[b.range, b.group ? b.cls?.name : '', b.proName].filter(Boolean).join(' · ')}
              </AppText>
            </View>
            <Tap onPress={() => router.back()} accessibilityLabel="Change date and time">
              <AppText variant="body" weight="semibold" color="link">
                Change
              </AppText>
            </Tap>
          </View>
          {b.home ? (
            <Tap onPress={() => setAddrOpen(true)} accessibilityLabel="Change service address" style={styles.row}>
              <Icon name="home" size={size.iconMd} />
              <View style={styles.flex}>
                <AppText variant="rowTitle">At your address</AppText>
                <AppText variant="bodySm" color="inkMuted" numberOfLines={1}>
                  {b.where.sub}
                </AppText>
              </View>
              <AppText variant="body" weight="semibold" color="link">
                Change
              </AppText>
            </Tap>
          ) : (
            <View style={styles.row}>
              <Icon name="pin" size={size.iconMd} />
              <View style={styles.flex}>
                <AppText variant="rowTitle">{b.where.label}</AppText>
                <AppText variant="bodySm" color="inkMuted">
                  {b.where.sub}
                </AppText>
              </View>
            </View>
          )}
        </View>

        <View style={styles.section}>
          <AppText variant="cardTitle">Your booking</AppText>
          {b.lines.map((l) => (
            <View key={l.id} style={styles.line}>
              <View style={styles.flex}>
                <View style={styles.lineName}>
                  <AppText variant="rowTitle" style={styles.shrink}>
                    {l.name}
                  </AppText>
                  {l.addOn ? <Pill label="ADD-ON" tone="ice" /> : null}
                </View>
                <AppText variant="bodySm" color="inkMuted">
                  {l.sub}
                </AppText>
              </View>
              <AppText variant="rowTitle">{aud(l.price)}</AppText>
            </View>
          ))}
          <View style={styles.total}>
            <AppText variant="rowTitleLg" weight="bold">
              Total
            </AppText>
            <AppText variant="sectionTitle">{aud(b.total)}</AppText>
          </View>
        </View>

        {b.group ? (
          <View style={styles.sectionTight}>
            <AppText variant="cardTitle">Players</AppText>
            <View style={styles.player}>
              <AppText variant="body" weight="semibold">{`Leo ${user.last}`}</AppText>
              <AppText variant="body" color="inkMuted">
                Age 7
              </AppText>
            </View>
            <AppText variant="bodySm" color="inkMuted">
              Bring a racquet and water. The coach supplies balls.
            </AppText>
          </View>
        ) : null}

        <View style={styles.sectionTight}>
          <AppText variant="cardTitle">Booking notes</AppText>
          <TextField multiline value={note} onChangeText={setNote} placeholder="Anything the provider should know? e.g. access, parking, special requests" accessibilityLabel="Booking notes" />
        </View>

        <View style={styles.policy}>
          <AppText variant="cardTitle">Cancellation policy</AppText>
          <AppText variant="body" color="inkMuted" lineHeight={21}>
            {b.policy}
          </AppText>
        </View>
      </ScrollBody>

      <StickyFooter summary={aud(b.total)} summarySub={`${b.group ? b.playersLabel : b.svcLabel} · ${b.shortDate}${start ? ` · ${start}` : ''}`} shadow>
        <Button label="Continue" size="md" elevated onPress={next} />
      </StickyFooter>

      <AddressSheet visible={addrOpen} onClose={() => setAddrOpen(false)} name={b.p.name} value={b.where.sub} onChange={(address) => setBooking({ address })} />
    </Screen>
  );
}

/** "Where should they come?" — saved addresses plus a new one (mobile businesses). */
function AddressSheet({ visible, onClose, name, value, onChange }: { visible: boolean; onClose: () => void; name: string; value: string; onChange: (a: string) => void }) {
  const [custom, setCustom] = useState('');
  const [draft, setDraft] = useState('');
  const list = [...SAVED_ADDRESSES, ...(custom ? [{ label: 'New address', line: custom, icon: 'plus' as const }] : [])];
  const use = () => {
    const a = draft.trim();
    if (!a) return;
    setCustom(a);
    setDraft('');
    onChange(a);
  };
  return (
    <Sheet visible={visible} onClose={onClose} title="Where should they come?" footer={<Button label="Done" size="md" block onPress={onClose} />}>
      <AppText variant="body" color="inkMuted" lineHeight={21}>
        {`${name} comes to you. Pick a saved address or add a new one.`}
      </AppText>
      <View accessibilityRole="radiogroup">
        {list.map((a, i) => (
          <TileRow
            key={a.label}
            icon={a.icon}
            title={a.label}
            sub={a.line}
            chevron={false}
            last={i === list.length - 1}
            accessibilityLabel={`${a.label}, ${a.line}`}
            onPress={() => onChange(a.line)}
            right={<Radio selected={value === a.line} />}
          />
        ))}
      </View>
      <View style={styles.newAddr}>
        <TextField
          label="Add a new address"
          value={draft}
          onChangeText={setDraft}
          onSubmitEditing={use}
          placeholder="Start typing your address"
          autoComplete="street-address"
          shape="pill"
          containerStyle={styles.flexGrow}
        />
        <Button label="Use" size="ml" variant={draft.trim() ? 'primary' : 'ghost'} disabled={!draft.trim()} onPress={use} />
      </View>
      <View style={styles.area}>
        <Icon name="check" size={size.iconSm} color="success" strokeWidth={2.6} />
        <AppText variant="bodySm" color="successStrong">{`Inside ${name}’s service area`}</AppText>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0, gap: spacing.xxs },
  flexGrow: { flex: 1 },
  shrink: { flexShrink: 1 },
  card: { backgroundColor: colors.surface, borderWidth: size.hairline, borderColor: colors.hairline, borderRadius: radius.x4, paddingTop: spacing.xl, paddingHorizontal: spacing.x2, paddingBottom: spacing.xs },
  biz: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, paddingBottom: spacing.lg },
  rating: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.lg, paddingVertical: spacing.lg, borderTopWidth: size.hairline, borderTopColor: colors.hairline },
  section: { gap: spacing.lg },
  sectionTight: { gap: spacing.ml },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.lg },
  lineName: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  total: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: spacing.lg, borderTopWidth: size.hairline, borderTopColor: colors.hairline },
  player: { minHeight: size.input, borderRadius: radius.x2, borderWidth: size.hairline, borderColor: colors.border, paddingHorizontal: spacing.xl, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  policy: { gap: spacing.sm },
  newAddr: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md },
  area: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
