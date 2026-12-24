import { useRef, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, useIsFocused } from 'expo-router';
import { ApiError } from '@/api/errors';
import { useApiMutation } from '@/api/hooks/useApiMutation';
import { useBiz } from '@/api/hooks/useBiz';
import { dealKeys } from '@/api/hooks/useBizCatalog';
import { bizEventKeys } from '@/api/hooks/useBizEvents';
import { bizApi, type Scan } from '@/api/services/biz';
import { InfoTable } from '@/components/common/InfoTable';
import { NAV_CLEARANCE } from '@/components/navigation/FloatingNav';
import { AppText, Button, Icon, IconButton, Screen, Sheet, SheetButtons, Tap, TextField, useTopInset } from '@/components/ui';
import { SCAN_REPEAT_MS, scanStatus } from '@/data/biz';
import { alpha, colors, gutter, radius, size, spacing } from '@/theme';

type Mode = 'tickets' | 'deals';

const FINDER = 250;
const CORNER = 44;
const CORNER_W = 4;
const LASER_H = 2;

/** Check in event tickets and redeem deals by QR (the camera) or typed code, on the server (BizScan). */
export default function BizScan() {
  const { id, mode: bizMode } = useBiz();
  const listed = bizMode === 'listed';
  const top = useTopInset(spacing.x2);
  const focused = useIsFocused();
  const [perm, askPerm] = useCameraPermissions();
  const [mode, setMode] = useState<Mode>(listed ? 'deals' : 'tickets');
  const [torch, setTorch] = useState(false);
  const [found, setFound] = useState<{ code: string; scan: Scan; done: { status: string; sub: string } | null } | null>(null);
  const [manual, setManual] = useState(false);
  const [code, setCode] = useState('');
  const last = useRef({ code: '', at: 0, failed: false });

  const check = useApiMutation((v: { code: string; redeem?: boolean }) => bizApi.scan(id!, v.code, v.redeem), {
    // A redeem changes ticket check-ins and deal claim counts.
    invalidate: id ? [bizEventKeys.all(id), dealKeys.all(id)] : [],
    onError: (e, v) => {
      if (e instanceof ApiError && v.code === last.current.code) last.current.failed = true;
    },
    onSuccess: (d, v) => {
      setFound({ code: v.code, ...d });
      setManual(false);
    },
  });
  const r = found?.scan ?? null;
  const st = r ? scanStatus(r, found?.done ?? null) : null;
  const close = () => {
    setFound(null);
    setManual(false);
  };
  const status = st?.ok ? { ...st, bg: st.done ? colors.successSoft : colors.surfaceSelected, icon: 'check' as const } : { ...st, bg: colors.surfaceMuted, icon: 'close' as const };
  // The camera keeps reading while a code is in view: look each one up once, and not while a result is open.
  const onScan = ({ data }: { data: string }) => {
    const now = Date.now();
    // A code the server refused stays refused while it's in view: one message, not one every few seconds.
    if (found || manual || check.isPending || (data === last.current.code && (last.current.failed || now - last.current.at < SCAN_REPEAT_MS))) return;
    last.current = { code: data, at: now, failed: false };
    check.mutate({ code: data });
  };
  const live = focused && !!perm?.granted;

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
          {live ? (
            <CameraView style={StyleSheet.absoluteFill} facing="back" enableTorch={torch} barcodeScannerSettings={{ barcodeTypes: ['qr'] }} onBarcodeScanned={found || manual ? undefined : onScan} />
          ) : perm && !perm.granted ? (
            <View style={styles.ask}>
              <AppText variant="bodySm" color="inkOnDark" align="center">
                Allow the camera to scan QR codes.
              </AppText>
              <Button label={perm.canAskAgain ? 'Allow camera' : 'Open settings'} variant="outlineLight" size="sm" onPress={() => (perm.canAskAgain ? askPerm() : Linking.openSettings())} />
            </View>
          ) : null}
          <View style={[styles.corner, styles.tl]} />
          <View style={[styles.corner, styles.tr]} />
          <View style={[styles.corner, styles.bl]} />
          <View style={[styles.corner, styles.br]} />
          <View style={styles.laser} />
        </View>
      </View>

      <View style={styles.demos}>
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

      <Sheet
        visible={!!r}
        onClose={close}
        title={r?.title}
        footer={
          r?.ok && !st?.done ? (
            <SheetButtons onCancel={close} label={r.action ?? ''} disabled={check.isPending} onPress={() => found && check.mutate({ code: found.code, redeem: true })} />
          ) : (
            <Button label="Scan next" size="md" block onPress={close} />
          )
        }
      >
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
        subtitle={mode === 'deals' ? 'Type the deal code under the customer’s QR, for example WHA-DEAL-7K2P9Q.' : 'Type the ticket code or order number under the QR.'}
        footer={<Button label="Check code" size="md" block disabled={!code.trim()} loading={check.isPending} onPress={() => check.mutate({ code: code.trim() })} />}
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
  finder: { width: FINDER, height: FINDER, borderRadius: radius.x9, backgroundColor: alpha.white05, overflow: 'hidden' },
  corner: { position: 'absolute', width: CORNER, height: CORNER, borderColor: colors.surface },
  tl: { left: 0, top: 0, borderLeftWidth: CORNER_W, borderTopWidth: CORNER_W, borderTopLeftRadius: radius.x7 },
  tr: { right: 0, top: 0, borderRightWidth: CORNER_W, borderTopWidth: CORNER_W, borderTopRightRadius: radius.x7 },
  bl: { left: 0, bottom: 0, borderLeftWidth: CORNER_W, borderBottomWidth: CORNER_W, borderBottomLeftRadius: radius.x7 },
  br: { right: 0, bottom: 0, borderRightWidth: CORNER_W, borderBottomWidth: CORNER_W, borderBottomRightRadius: radius.x7 },
  laser: { position: 'absolute', left: spacing.x6, right: spacing.x6, top: (FINDER - LASER_H) / 2, height: LASER_H, backgroundColor: colors.accent, shadowColor: colors.accent, shadowOpacity: 1, shadowRadius: spacing.sm, shadowOffset: { width: 0, height: 0 } },
  demos: { paddingHorizontal: gutter, paddingBottom: NAV_CLEARANCE - spacing.ml, gap: spacing.lg },
  ask: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center', gap: spacing.lg, padding: spacing.x6 },
  navBed: { position: 'absolute', left: 0, right: 0, bottom: 0, height: NAV_CLEARANCE - spacing.x9, backgroundColor: colors.surfaceSoft, zIndex: -1 },
  status: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, paddingVertical: spacing.lg, paddingHorizontal: spacing.xl, borderRadius: radius.x3 },
  statusIcon: { width: size.chip, height: size.chip, borderRadius: size.chip / 2, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
});
