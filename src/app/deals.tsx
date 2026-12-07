import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Coupon } from '@/components/common/Coupon';
import { DealCode } from '@/components/common/DealCode';
import { AppImage, AppText, Button, EmptyState, Header, Screen, ScrollBody, Sheet, Tap, UnderlineTabs } from '@/components/ui';
import { MY_DEALS, type ClaimedDeal, type DealStatus } from '@/data/rewards';
import { colors, palette, radius, spacing } from '@/theme';

const TABS: DealStatus[] = ['Active', 'Used', 'Expired'];
const HINT: Record<DealStatus, string> = {
  Active: 'Enter the code as a promo code when you pay in the app, or show the QR in store. Each deal works once.',
  Used: 'Deals you’ve already redeemed.',
  Expired: 'These deals ended before you used them.',
};
const QR = 176;
const LOGO = 20;

/** Claimed deals with QR redemption (MyDeals). */
export default function MyDeals() {
  const [tab, setTab] = useState<DealStatus>('Active');
  const [qr, setQr] = useState<ClaimedDeal | null>(null);
  const list = MY_DEALS.filter((d) => d.st === tab);

  return (
    <Screen>
      <Header title="My deals" large>
        <UnderlineTabs items={TABS.map((t) => ({ key: t, label: `${t} (${MY_DEALS.filter((d) => d.st === t).length})` }))} value={tab} onChange={setTab} style={styles.tabs} />
      </Header>
      <ScrollBody gap={spacing.lg}>
        <AppText variant="bodySm" color="inkMuted">
          {HINT[tab]}
        </AppText>
        {list.map((d) => {
          const active = d.st === 'Active';
          const used = d.st === 'Used';
          return (
            <Coupon key={d.id} big={d.big} small={d.small} stubColor={active ? colors.surfaceSelected : palette.gray50} dimmed={d.st === 'Expired'}>
              <Tap onPress={() => router.push(d.href)} style={styles.biz}>
                <View style={styles.logo}>
                  <AppImage source={d.img} />
                </View>
                <AppText variant="bodySm" weight="semibold" color="link">
                  {d.biz}
                </AppText>
              </Tap>
              <AppText variant="rowTitle" lineHeight={20}>
                {d.title}
              </AppText>
              <View style={styles.foot}>
                <AppText variant="caption" weight={used || d.soon ? 'semibold' : 'regular'} color={used ? 'success' : d.soon ? 'ink' : 'inkMuted'}>
                  {used ? `✓ ${d.note}` : d.soon ? 'Ends in 7 days' : d.note}
                </AppText>
                {active ? <Button label="Show QR" icon="qr" size="xs" onPress={() => setQr(d)} accessibilityLabel={`Show QR for ${d.title}`} /> : null}
              </View>
            </Coupon>
          );
        })}
        {list.length === 0 ? (
          <EmptyState icon="tag" title="No deals here yet" message="Claim deals from businesses and events, and they’ll show up here." action={<Button label="Explore deals" size="md" onPress={() => router.navigate('/explore')} />} />
        ) : null}
      </ScrollBody>

      <Sheet visible={!!qr} onClose={() => setQr(null)} subtitle={qr?.biz} title={qr?.title} footer={<Button label="Done" size="md" block onPress={() => setQr(null)} />}>
        {qr ? <DealCode code={qr.code} qrSize={QR} caption={`${qr.title} · ${qr.note}`} note={`${qr.biz} scans this QR to redeem it. One use per person. Turn your brightness up.`} /> : null}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  tabs: { marginTop: spacing.xs, marginBottom: -spacing.ml },
  biz: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  logo: { width: LOGO, height: LOGO, borderRadius: radius.md, overflow: 'hidden' },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, marginTop: spacing.sm },
});
