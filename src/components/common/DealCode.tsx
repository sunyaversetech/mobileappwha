import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { AppText, Icon, Tap } from '@/components/ui';
import { colors, radius, size, spacing } from '@/theme';
import { QrCode } from './QrCode';

export type DealCodeProps = {
  code: string;
  /** Line under the code ("Save A$10 on your order · Ends 10 Dec"). */
  caption: string;
  /** Shield note under the card (who scans it, how often it works). */
  note: string;
  qrSize?: number;
};

/** QR + promo code card with a copy button and a shield note (My deals, claimed deal sheets). */
export function DealCode({ code, caption, note, qrSize = 168 }: DealCodeProps) {
  const [copied, setCopied] = useState<string | null>(null);
  const on = copied === code;
  const copy = async () => {
    await Clipboard.setStringAsync(code);
    setCopied(code);
  };
  return (
    <>
      <View style={styles.card}>
        <View style={styles.qrPad}>
          <QrCode value={code} size={qrSize} />
        </View>
        <AppText variant="eyebrow" tracking="label" color="inkMuted">
          Or use code
        </AppText>
        <View style={styles.codeRow}>
          <AppText variant="title" style={styles.code}>
            {code}
          </AppText>
          <Tap onPress={copy} accessibilityLabel={`Copy code ${code}`} style={[styles.copy, on && styles.copied]}>
            <Icon name={on ? 'check' : 'copy'} size={size.iconSm} color={on ? 'success' : 'ink'} />
            <AppText variant="bodySm" weight="semibold" color={on ? 'success' : 'ink'}>
              {on ? 'Copied' : 'Copy'}
            </AppText>
          </Tap>
        </View>
        <AppText variant="bodySm" color="inkSoft" align="center">
          {caption}
        </AppText>
      </View>
      <View style={styles.note}>
        <Icon name="shieldCheck" size={size.icon} color="accent" strokeWidth={2.1} />
        <AppText variant="bodySm" color="inkSoft" lineHeight={19} style={styles.flex}>
          {note}
        </AppText>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { borderWidth: size.hairline, borderColor: colors.border, borderRadius: radius.x5, paddingTop: spacing.x3, paddingHorizontal: spacing.x2, paddingBottom: spacing.xl, alignItems: 'center', gap: spacing.ml },
  qrPad: { padding: spacing.ml, backgroundColor: colors.surface },
  codeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.ml, marginTop: -spacing.sm },
  code: { letterSpacing: 2 },
  copy: { height: size.chipSm, paddingHorizontal: spacing.lg, borderRadius: size.chipSm / 2, borderWidth: size.hairline, borderColor: colors.borderBlue, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', gap: 5 },
  copied: { borderColor: colors.successBorder, backgroundColor: colors.successSoft },
  note: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.ml, backgroundColor: colors.surfaceSelected, borderRadius: radius.x2, paddingVertical: spacing.lg, paddingHorizontal: spacing.xl },
});
