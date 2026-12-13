import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, fontSize, radius, size, spacing, type IconName } from '@/theme';
import { AppImage } from './AppImage';
import { AppText } from './AppText';
import { Toggle } from './Controls';
import { Icon } from './Icon';
import { Tap } from './Tap';

/* ---------- MenuRow ---------- */

export type MenuRowProps = {
  label: string;
  sub?: string;
  /** Colour for the sub line (e.g. amber while paused). */
  subColor?: string;
  icon?: IconName;
  iconColor?: string;
  value?: string;
  right?: ReactNode;
  onPress?: () => void;
  chevron?: boolean;
  /** Hide the bottom hairline (last row). */
  last?: boolean;
  /** Draw a top hairline too. */
  first?: boolean;
  danger?: boolean;
  bold?: boolean;
  minHeight?: number;
  style?: StyleProp<ViewStyle>;
};

/** Settings-style row: icon, label (+ sub), value / badge, chevron, hairline. */
export function MenuRow({ label, sub, subColor = colors.inkMuted, icon, iconColor, value, right, onPress, chevron = true, last, first, danger, bold, minHeight = size.buttonLg, style }: MenuRowProps) {
  const ink = danger ? colors.danger : colors.ink;
  const content = (
    <>
      {icon ? <Icon name={icon} size={size.iconMd} color={iconColor ?? ink} /> : null}
      <View style={styles.texts}>
        <AppText variant="bodyLg" weight={bold ? 'semibold' : 'medium'} color={ink}>
          {label}
        </AppText>
        {sub ? (
          <AppText variant="bodySm" color={subColor}>
            {sub}
          </AppText>
        ) : null}
      </View>
      {value ? (
        <AppText variant="body" color="inkMuted" numberOfLines={1} style={styles.value}>
          {value}
        </AppText>
      ) : null}
      {right}
      {chevron && onPress ? <Icon name="chevronRight" size={size.icon} color="inkFaint" /> : null}
    </>
  );
  const rowStyle = [styles.row, { minHeight }, !last && styles.bottom, first && styles.top, style];
  return onPress ? (
    <Tap onPress={onPress} style={rowStyle}>
      {content}
    </Tap>
  ) : (
    <View style={rowStyle}>{content}</View>
  );
}

/* ---------- SectionHeader ---------- */

export type SectionHeaderProps = {
  title: string;
  sub?: string;
  eyebrow?: string;
  action?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
};

/** Section title with optional eyebrow, trailing note or link. */
export function SectionHeader({ title, sub, eyebrow, action, onAction, style }: SectionHeaderProps) {
  return (
    <View style={[styles.section, style]}>
      <View style={styles.sectionTitles}>
        {eyebrow ? (
          <AppText variant="eyebrow" color="link" tracking="eyebrow">
            {eyebrow}
          </AppText>
        ) : null}
        <AppText variant="sectionTitle">{title}</AppText>
      </View>
      {sub ? (
        <AppText variant="bodySm" color="inkMuted" numberOfLines={1}>
          {sub}
        </AppText>
      ) : null}
      {action ? (
        <Tap onPress={onAction}>
          <AppText variant="body" weight="semibold" color="link">
            {action}
          </AppText>
        </Tap>
      ) : null}
    </View>
  );
}

/** Small uppercase group label (e.g. "PREFERENCES"). */
export function GroupLabel({ children, style, color, plain }: { children: string; style?: StyleProp<ViewStyle>; color?: string; plain?: boolean }) {
  return (
    <View style={style}>
      <AppText variant={plain ? 'bodySm' : 'label'} weight={plain ? 'bold' : undefined} tracking={plain ? 'wide' : undefined} color={color ?? (plain ? 'inkFaint' : 'inkMuted')}>
        {children}
      </AppText>
    </View>
  );
}

/* ---------- SwitchRow ---------- */

export type SwitchRowProps = { label: string; sub?: string; value: boolean; onChange: (v: boolean) => void; last?: boolean; style?: StyleProp<ViewStyle> };

/** Label + description with a toggle on the right (settings, filters). */
export function SwitchRow({ label, sub, value, onChange, last, style }: SwitchRowProps) {
  return (
    <Tap accessibilityRole="switch" accessibilityState={{ checked: value }} onPress={() => onChange(!value)} style={[styles.switchRow, !last && styles.bottom, style]}>
      <View style={styles.texts}>
        <AppText variant="rowTitle">{label}</AppText>
        {sub ? (
          <AppText variant="bodySm" color="inkMuted">
            {sub}
          </AppText>
        ) : null}
      </View>
      <Toggle value={value} onChange={onChange} accessibilityLabel={label} />
    </Tap>
  );
}

/* ---------- Avatar ---------- */

export type AvatarProps = {
  initials: string;
  /** Photo URL; initials show while it is missing. */
  image?: string | null;
  size?: number;
  square?: boolean;
  background?: string;
  color?: string;
  style?: StyleProp<ViewStyle>;
};

/** Initials or photo avatar (people round, businesses rounded-square). */
export function Avatar({ initials, image, size: s = size.avatar, square, background = colors.surfaceIce, color = colors.ink, style }: AvatarProps) {
  const fs = s >= size.avatarLg ? fontSize.h3 : s >= size.avatar ? fontSize.bodyLg + 1 : fontSize.small;
  return (
    <View style={[styles.avatar, { width: s, height: s, borderRadius: square ? radius.xl : s / 2, backgroundColor: background, overflow: 'hidden' }, style]}>
      {image ? (
        <AppImage source={image} />
      ) : (
        <AppText variant="railTitle" color={color} style={{ fontSize: fs, lineHeight: fs + 4 }}>
          {initials}
        </AppText>
      )}
    </View>
  );
}

/* ---------- Card ---------- */

export type CardProps = { children: ReactNode; tone?: 'outline' | 'soft' | 'ice' | 'dark' | 'plain'; padding?: number; gap?: number; radius?: number; style?: StyleProp<ViewStyle>; onPress?: () => void };

/** Rounded container: outlined white, soft grey, ice blue or navy. */
export function Card({ children, tone = 'outline', padding = spacing.x2, gap, radius: r = radius.x4, style, onPress }: CardProps) {
  const t = {
    outline: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.hairline },
    soft: { backgroundColor: colors.surfaceSoft },
    ice: { backgroundColor: colors.surfaceSelected },
    dark: { backgroundColor: colors.surfaceDark },
    plain: { backgroundColor: colors.surface },
  }[tone];
  const s = [{ padding, gap, borderRadius: r }, t, style];
  return onPress ? (
    <Tap onPress={onPress} style={s}>
      {children}
    </Tap>
  ) : (
    <View style={s}>{children}</View>
  );
}

/* ---------- KeyValue ---------- */

/** "Label ........ value" line used in summaries and receipts. */
export function KeyValue({ label, value, strong, muted, valueColor }: { label: string; value: string; strong?: boolean; muted?: boolean; valueColor?: string }) {
  return (
    <View style={styles.kv}>
      <AppText variant={strong ? 'rowTitleLg' : 'body'} color={muted ? 'inkMuted' : 'ink'} weight={strong ? 'bold' : undefined} style={styles.kvLabel}>
        {label}
      </AppText>
      <AppText variant={strong ? 'rowTitleLg' : 'body'} weight={strong ? 'bold' : 'semibold'} color={valueColor ?? (muted ? 'inkMuted' : 'ink')}>
        {value}
      </AppText>
    </View>
  );
}

/* ---------- EmptyState ---------- */

export function EmptyState({ icon, title, message, action }: { icon: IconName; title: string; message?: string; action?: ReactNode }) {
  return (
    <View style={styles.empty}>
      <Icon name={icon} size={44} color={colors.inkFaint} strokeWidth={1.6} />
      <AppText variant="cardTitle" align="center">
        {title}
      </AppText>
      {message ? (
        <AppText variant="body" color="inkMuted" align="center">
          {message}
        </AppText>
      ) : null}
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xl },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xl, paddingVertical: spacing.xl },
  bottom: { borderBottomWidth: size.hairline, borderBottomColor: colors.hairline },
  top: { borderTopWidth: size.hairline, borderTopColor: colors.hairline },
  texts: { flex: 1, minWidth: 0, gap: spacing.xxs },
  value: { maxWidth: '45%' },
  section: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: spacing.ml },
  sectionTitles: { flex: 1, minWidth: 0, gap: spacing.xxs },
  avatar: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  kv: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing.lg },
  kvLabel: { flex: 1 },
  empty: { paddingVertical: spacing.x16, paddingHorizontal: spacing.lg, alignItems: 'center', gap: spacing.ml },
});
