import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { InfoTable } from '@/components/common/InfoTable';
import { NAV_CLEARANCE } from '@/components/navigation/FloatingNav';
import { AppText, Button, Icon, IconButton, Screen, Sheet, SheetButtons, Tap, TextField, useTopInset } from '@/components/ui';
import { SCAN_DEMOS, scanCode, scanResults, type ScanKind } from '@/data/biz';
import { alpha, colors, gutter, radius, size, spacing } from '@/theme';
import { useBiz } from '@/api/hooks/useBiz';

type Mode = 'tickets' | 'deals';

const FINDER = 250;
const CORNER = 44;
const CORNER_W = 4;
const LASER_H = 2;

/** Check in event tickets and redeem deals by QR or typed code (BizScan). */
export default function BizScan() {
  const { mode: bizMode } = useBiz();
  const listed = bizMode === 'listed';
  const top = useTopInset(spacing.x2);
  const [mode, setMode] = useState<Mode>(listed ? 'deals' : 'tickets');
  const [torch, setTorch] = useState(false);
  const [res, setRes] = useState<ScanKind | null>(null);
  const [done, setDone] = useState<Partial<Record<ScanKind, boolean>>>({});
  const [manual, setManual] = useState(false);
  const [code, setCode] = useState('');

  const R = scanResults(listed);
  const r = res ? R[res] : null;
  const isDone = !!(res && done[res]);
  const close = () => {
    setRes(null);
    setManual(false);
  };
  const status = r?.ok
    ? { status: isDone ? r.doneStatus : 'Valid', sub: isDone ? r.doneSub : res === 'ticket' ? 'Ticket is genuine and not yet used' : 'Deal is active and belongs to your business', bg: isDone ? colors.successSoft : colors.surfaceSelected, icon: 'check' as const }
    : { status: r?.status, sub: r?.statusSub, bg: colors.surfaceMuted, icon: 'close' as const };

  return (
    <Screen background={colors.surfaceDarkInk} statusBar="light">
      <View style={[styles.head, { paddingTop: top }]}>
        <IconButton icon="chevronLeft" iconColor={colors.inkOnDark} accessibilityLabel="Back" onPress={() => router.navigate('/home')} style={styles.back} />
        <AppText variant="headerTitle" color="inkOnDark" style={styles.flex}>
          {mode === 'deals' ? 'Scan a deal' : 'Scan a ticket'}
        </AppText>
        <Tap onPress={() => setTorch(!torch)} accessibilityRole="switch" accessibilityState={{ checked: torch }} accessibilityLabel="Torch" style={[styles.torch, torch && styles.torchOn]}>
          <Icon name="torch" size={size.icon} color="inkOnDark" strokeWidth={2.2} />
        </Tap>
      </View>

      {listed ? null : (
        <View accessibilityRole="tablist" style={styles.modes}>
          {(
            [
              ['tickets', 'Event tickets', 'ticket'],
              ['deals', 'Deals', 'tag'],
            ] as const
          ).map(([k, label, icon]) => {
            const on = mode === k;
            return (
              <Tap key={k} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => setMode(k)} style={[styles.mode, on && styles.modeOn]}>
                <Icon name={icon} size={size.iconSm + 2} color={on ? 'ink' : 'inkOnDark'} strokeWidth={2.2} />
                <AppText variant="body" weight="semibold" color={on ? 'ink' : 'inkOnDark'}>
                  {label}
                </AppText>
              </Tap>
            );
          })}
        </View>
      )}
      <AppText variant="body" color={colors.borderBlue} lineHeight={21} style={styles.hint}>
        {mode === 'deals'
          ? 'Point the camera at the customer’s deal QR. We check it belongs to you and hasn’t been used. Each deal works once per customer.'
          : 'Point the camera at the guest’s ticket QR to check them in. We check it’s genuine and not already used.'}
      </AppText>

      <View style={styles.stage}>
        <View accessibilityLabel="Camera viewfinder" style={styles.finder}>
          <View style={[styles.corner, styles.tl]} />
          <View style={[styles.corner, styles.tr]} />
          <View style={[styles.corner, styles.bl]} />
          <View style={[styles.corner, styles.br]} />
          <View style={styles.laser} />
        </View>
      </View>

      <View style={styles.demos}>
        <AppText variant="eyebrow" tracking="label" color="inkFaint">
          Try a demo scan
        </AppText>
        <View style={styles.wrap}>
          {SCAN_DEMOS[mode].map((d) => (
            <Tap key={d.kind} onPress={() => setRes(d.kind)} style={styles.demo}>
              <AppText variant="bodySm" weight="semibold" color="inkOnDark">
                {d.label}
              </AppText>
            </Tap>
          ))}
        </View>
        <Button
          label="Enter code instead"
          variant="outlineLight"
          size="md"
          block
          onPress={() => {
            setCode('');
            setManual(true);
          }}
        />
      </View>
      <View style={styles.navBed} />

      <Sheet visible={!!r} onClose={close} title={r?.title} footer={r?.ok && !isDone ? <SheetButtons onCancel={close} label={r.action ?? ''} onPress={() => res && setDone({ ...done, [res]: true })} /> : <Button label="Scan next" size="md" block onPress={close} />}>
        <View style={[styles.status, { backgroundColor: status.bg }]}>
          <View style={styles.statusIcon}>
            <Icon name={status.icon} size={size.iconMd} strokeWidth={2.6} />
          </View>
          <View style={styles.flex}>
            <AppText variant="rowTitle" weight="bold">
              {status.status ?? ''}
            </AppText>
            <AppText variant="bodySm" color="inkSoft">
              {status.sub ?? ''}
            </AppText>
          </View>
        </View>
        <InfoTable plain rows={(r?.rows ?? []).map(([label, value]) => ({ label, value }))} />
      </Sheet>

      <Sheet
        visible={manual && !r}
        onClose={close}
        title="Enter code"
        subtitle={mode === 'deals' ? 'Type the deal code under the customer’s QR, for example WHA-FADE20.' : 'Type the ticket number under the QR, for example T-30981.'}
        footer={<Button label="Check code" size="md" block disabled={!code.trim()} onPress={() => setRes(scanCode(mode, code, !!done.deal))} />}
      >
        <TextField value={code} onChangeText={(v) => setCode(v.toUpperCase())} placeholder="Code" autoCapitalize="characters" autoCorrect={false} shape="pill" accessibilityLabel="Code" />
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0, gap: spacing.xxs },
  head: { paddingHorizontal: gutter, paddingBottom: spacing.lg, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  back: { marginLeft: -spacing.ml },
  torch: { width: size.chip, height: size.chip, borderRadius: size.chip / 2, backgroundColor: alpha.white14, alignItems: 'center', justifyContent: 'center' },
  torchOn: { backgroundColor: colors.accent },
  modes: { marginHorizontal: gutter, marginBottom: spacing.lg, padding: spacing.xs, borderRadius: radius.x7, backgroundColor: alpha.white10, flexDirection: 'row', gap: spacing.xs },
  mode: { flex: 1, height: size.chip, borderRadius: size.chip / 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  modeOn: { backgroundColor: colors.surface },
  hint: { marginHorizontal: gutter },
  stage: { flex: 1, minHeight: 0, alignItems: 'center', justifyContent: 'center' },
  finder: { width: FINDER, height: FINDER, borderRadius: radius.x9, backgroundColor: alpha.white05 },
  corner: { position: 'absolute', width: CORNER, height: CORNER, borderColor: colors.surface },
  tl: { left: 0, top: 0, borderLeftWidth: CORNER_W, borderTopWidth: CORNER_W, borderTopLeftRadius: radius.x7 },
  tr: { right: 0, top: 0, borderRightWidth: CORNER_W, borderTopWidth: CORNER_W, borderTopRightRadius: radius.x7 },
  bl: { left: 0, bottom: 0, borderLeftWidth: CORNER_W, borderBottomWidth: CORNER_W, borderBottomLeftRadius: radius.x7 },
  br: { right: 0, bottom: 0, borderRightWidth: CORNER_W, borderBottomWidth: CORNER_W, borderBottomRightRadius: radius.x7 },
  laser: { position: 'absolute', left: spacing.x6, right: spacing.x6, top: (FINDER - LASER_H) / 2, height: LASER_H, backgroundColor: colors.accent, shadowColor: colors.accent, shadowOpacity: 1, shadowRadius: spacing.sm, shadowOffset: { width: 0, height: 0 } },
  demos: { paddingHorizontal: gutter, paddingBottom: NAV_CLEARANCE - spacing.ml, gap: spacing.lg },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  demo: { height: size.chipMd, paddingHorizontal: spacing.xl, borderRadius: size.chipMd / 2, borderWidth: size.border, borderColor: alpha.white35, backgroundColor: alpha.white08, justifyContent: 'center' },
  navBed: { position: 'absolute', left: 0, right: 0, bottom: 0, height: NAV_CLEARANCE - spacing.x9, backgroundColor: colors.surfaceSoft, zIndex: -1 },
  status: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, paddingVertical: spacing.lg, paddingHorizontal: spacing.xl, borderRadius: radius.x3 },
  statusIcon: { width: size.chip, height: size.chip, borderRadius: size.chip / 2, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
});
