import { memo, useMemo } from 'react';
import Svg, { Path, Rect } from 'react-native-svg';
import { colors } from '@/theme';

const N = 25;

/** One of the three corner squares. */
function Finder({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <>
      <Rect x={x} y={y} width={7} height={7} fill={color} />
      <Rect x={x + 1} y={y + 1} width={5} height={5} fill={colors.surface} />
      <Rect x={x + 2} y={y + 2} width={3} height={3} fill={color} />
    </>
  );
}

/** Deterministic QR-style pattern for a code (visual only; real codes come from the backend). */
function QrCodeBase({ value, size, color = colors.ink }: { value: string; size: number; color?: string }) {
  const d = useMemo(() => {
    let seed = [...value].reduce((a, c) => (Math.imul(a ^ c.charCodeAt(0), 16777619) >>> 0), 2166136261);
    const rnd = () => {
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      return (seed >>> 0) / 4294967296;
    };
    const finder = (x: number, y: number) => x < 8 && y < 8;
    const inFinder = (x: number, y: number) => finder(x, y) || finder(N - 1 - x, y) || finder(x, N - 1 - y);
    let path = '';
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!inFinder(x, y) && rnd() > 0.52) path += `M${x} ${y}h1v1h-1z`;
    return path;
  }, [value]);

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${N} ${N}`} accessibilityLabel={`QR code ${value}`}>
      <Rect width={N} height={N} fill={colors.surface} />
      <Path d={d} fill={color} />
      {[
        [0, 0],
        [N - 7, 0],
        [0, N - 7],
      ].map(([x, y]) => (
        <Finder key={`${x}-${y}`} x={x} y={y} color={color} />
      ))}
    </Svg>
  );
}

export const QrCode = memo(QrCodeBase);
