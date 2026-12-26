import { memo, useMemo } from 'react';
import Svg, { Path, Rect } from 'react-native-svg';
import { create } from 'qrcode/lib/core/qrcode';
import { colors } from '@/theme';

/** Blank modules around the code, so scanners can find its edges. */
const QUIET = 3;

/** The dark modules as one SVG path, a run of neighbours per rectangle. Null when there is nothing to encode. */
function qrPath(value: string): { d: string; n: number } | null {
  if (!value) return null;
  const { size, data } = create(value, { errorCorrectionLevel: 'M' }).modules;
  let d = '';
  for (let y = 0; y < size; y++) {
    let x = 0;
    while (x < size) {
      if (!data[y * size + x]) {
        x++;
        continue;
      }
      const start = x;
      while (x < size && data[y * size + x]) x++;
      d += `M${start + QUIET} ${y + QUIET}h${x - start}v1h-${x - start}z`;
    }
  }
  return { d, n: size + QUIET * 2 };
}

/** A real, scannable QR code for a ticket or deal code (what the business scanner reads). */
function QrCodeBase({ value, size, color = colors.ink }: { value: string | null | undefined; size: number; color?: string }) {
  const qr = useMemo(() => qrPath(value ?? ''), [value]);
  const n = qr?.n ?? 1;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${n} ${n}`} accessibilityLabel={value ? `QR code ${value}` : 'QR code'}>
      <Rect width={n} height={n} fill={colors.surface} />
      {qr ? <Path d={qr.d} fill={color} /> : null}
    </Svg>
  );
}

export const QrCode = memo(QrCodeBase);
