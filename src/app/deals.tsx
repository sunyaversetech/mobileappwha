import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useMyDeals } from '@/api/hooks/useAccount';
import type { MyDeal } from '@/api/services/account';
import { Coupon } from '@/components/common/Coupon';
import { DealCode } from '@/components/common/DealCode';
import { LoadState } from '@/components/common/LoadState';
import { AppImage, AppText, Button, EmptyState, Header, Screen, ScrollBody, Sheet, Tap, UnderlineTabs } from '@/components/ui';
import { openRef } from '@/lib/nav';
import { usePullRefresh } from '@/lib/usePullRefresh';
import { colors, palette, radius, spacing } from '@/theme';

type DealStatus = 'Active' | 'Used' | 'Expired';
const TABS: DealStatus[] = ['Active', 'Used', 'Expired'];
const STATUS: Record<DealStatus, MyDeal['status']> = { Active: 'active', Used: 'used', Expired: 'expired' };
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
  const [qr, setQr] = useState<MyDeal | null>(null);
  const q = useMyDeals();
  const refresh = usePullRefresh(q);
  const all = q.data?.items ?? [];
  const list = all.filter((d) => d.status === STATUS[tab]);
  const count = (t: DealStatus) => q.data?.counts[STATUS[t]] ?? 0;

  return (
    <Screen>
      <Header title="My deals" large>
        <UnderlineTabs items={TABS.map((t) => ({ key: t, label: `${t} (${count(t)})` }))} value={tab} onChange={setTab} style={styles.tabs} />
      </Header>
      <ScrollBody gap={spacing.lg} refreshControl={refresh}>
        <AppText variant="bodySm" color="inkMuted">
          {HINT[tab]}
        </AppText>
        <LoadState skeleton="cards" query={q}>
          {list.map((d) => {
            const active = d.status === 'active';
            const used = d.status === 'used';
            const biz = d.business;
            return (
              <Coupon key={d.id} big={d.big} small={d.small} stubColor={active ? colors.surfaceSelected : palette.gray50} dimmed={d.status === 'expired'}>
                {biz ? (
                  <Tap onPress={() => openRef({ kind: 'service', id: biz.id }, 'deals')} style={styles.biz}>
                    <View style={styles.logo}>
                      <AppImage source={biz.image ?? d.image} />
                    </View>
                    <AppText variant="bodySm" weight="semibold" color="link">
                      {biz.name}
                    </AppText>
                  </Tap>
                ) : null}
                <AppText variant="rowTitle" lineHeight={20}>
                  {d.title}
                </AppText>
                <View style={styles.foot}>
                  <AppText variant="caption" weight={used || d.ends_soon ? 'semibold' : 'regular'} color={used ? 'success' : d.ends_soon ? 'ink' : 'inkMuted'}>
                    {used ? `✓ ${d.note}` : d.note}
                  </AppText>
                  {active ? <Button label="Show QR" icon="qr" size="xs" onPress={() => setQr(d)} accessibilityLabel={`Show QR for ${d.title}`} /> : null}
                </View>
              </Coupon>
            );
          })}
          {list.length === 0 ? (
            <EmptyState icon="tag" title="No deals here yet" message="Claim deals from businesses and events, and they’ll show up here." action={<Button label="Explore deals" size="md" onPress={() => router.navigate('/explore')} />} />
          ) : null}
        </LoadState>
      </ScrollBody>

      <Sheet visible={!!qr} onClose={() => setQr(null)} subtitle={qr?.business?.name} title={qr?.title} footer={<Button label="Done" size="md" block onPress={() => setQr(null)} />}>
        {qr ? <DealCode code={qr.code} qrSize={QR} caption={`${qr.title} · ${qr.note}`} note={`${qr.business?.name ?? 'The business'} scans this QR to redeem it. One use per person. Turn your brightness up.`} /> : null}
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
