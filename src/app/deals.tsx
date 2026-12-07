import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Coupon } from '@/components/common/Coupon';
import { QrCode } from '@/components/common/QrCode';
import { AppImage, AppText, Button, EmptyState, Header, Icon, Screen, ScrollBody, Sheet, Tap, UnderlineTabs } from '@/components/ui';
import { MY_DEALS, type ClaimedDeal, type DealStatus } from '@/data/rewards';
import { colors, palette, radius, size, spacing } from '@/theme';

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
  const [copied, setCopied] = useState<string | null>(null);
  const list = MY_DEALS.filter((d) => d.st === tab);
  const isCopied = !!qr && copied === qr.code;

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
        {qr ? (
          <>
            <View style={styles.qrCard}>
              <View style={styles.qrPad}>
                <QrCode value={qr.code} size={QR} />
              </View>
              <AppText variant="eyebrow" tracking="label" color="inkMuted">
                Or use code
              </AppText>
              <View style={styles.codeRow}>
                <AppText variant="title" style={styles.code}>
                  {qr.code}
                </AppText>
                <Tap onPress={() => setCopied(qr.code)} accessibilityLabel={`Copy code ${qr.code}`} style={[styles.copy, isCopied && styles.copied]}>
                  <Icon name={isCopied ? 'check' : 'copy'} size={size.iconSm} color={isCopied ? 'success' : 'ink'} />
                  <AppText variant="bodySm" weight="semibold" color={isCopied ? 'success' : 'ink'}>
                    {isCopied ? 'Copied' : 'Copy'}
                  </AppText>
                </Tap>
              </View>
              <AppText variant="bodySm" color="inkSoft">{`${qr.title} · ${qr.note}`}</AppText>
            </View>
            <View style={styles.note}>
              <Icon name="shieldCheck" size={size.icon} color="accent" strokeWidth={2.1} />
              <AppText variant="bodySm" color="inkSoft" lineHeight={19} style={styles.flex}>
                {`${qr.biz} scans this QR to redeem it. One use per person. Turn your brightness up.`}
              </AppText>
            </View>
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  tabs: { marginTop: spacing.xs, marginBottom: -spacing.ml },
  biz: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  logo: { width: LOGO, height: LOGO, borderRadius: radius.md, overflow: 'hidden' },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, marginTop: spacing.sm },
  qrCard: { borderWidth: size.hairline, borderColor: colors.border, borderRadius: radius.x5, paddingTop: spacing.x3, paddingHorizontal: spacing.x2, paddingBottom: spacing.xl, alignItems: 'center', gap: spacing.ml },
  qrPad: { padding: spacing.ml, backgroundColor: colors.surface },
  codeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.ml, marginTop: -spacing.sm },
  code: { letterSpacing: 2 },
  copy: { height: size.chipSm, paddingHorizontal: spacing.lg, borderRadius: size.chipSm / 2, borderWidth: size.hairline, borderColor: colors.borderBlue, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', gap: 5 },
  copied: { borderColor: colors.successBorder, backgroundColor: colors.successSoft },
  note: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.ml, backgroundColor: colors.surfaceSelected, borderRadius: radius.x2, paddingVertical: spacing.lg, paddingHorizontal: spacing.xl },
});
