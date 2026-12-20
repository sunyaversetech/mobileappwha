import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, KeyboardAvoidingView, Modal, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { alpha, colors, gutter, motion, radius, size, spacing } from '@/theme';
import { AppText } from './AppText';
import { Button, IconButton } from './Button';
import { Handle } from './Controls';
import { KeyboardScrollView } from './KeyboardScroll';
import { useBottomInset, useTopInset } from './Screen';
import { ModalToast } from './Toast';

export type SheetProps = {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children?: ReactNode;
  /** Sticky footer (buttons) under the scrolling content. */
  footer?: ReactNode;
  /** Max height as a fraction of the window. */
  maxHeight?: number;
  /** Hide the round close button in the title row. */
  hideClose?: boolean;
  scroll?: boolean;
  gap?: number;
};

/** Bottom sheet with scrim, drag handle, title row and close button. */
export function Sheet({ visible, onClose, title, subtitle, children, footer, maxHeight = 0.92, hideClose, scroll = true, gap = spacing.lg }: SheetProps) {
  const { height } = useWindowDimensions();
  const bottom = useBottomInset(spacing.x4);
  const top = useTopInset(spacing.md);
  const [mounted, setMounted] = useState(visible);
  const [anim] = useState(() => new Animated.Value(0));
  // Mount as soon as it opens; unmount only after the close animation ends.
  if (visible && !mounted) setMounted(true);

  useEffect(() => {
    Animated.timing(anim, {
      toValue: visible ? 1 : 0,
      duration: motion.base,
      easing: Easing.bezier(0.2, 0.8, 0.2, 1),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished && !visible) setMounted(false);
    });
  }, [visible, anim]);

  if (!mounted) return null;
  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [height * 0.6, 0] });
  const Body = scroll ? KeyboardScrollView : View;

  return (
    <Modal transparent visible={mounted} onRequestClose={onClose} statusBarTranslucent animationType="none">
      {/* The sheet sits at the bottom of this box (not pinned to the screen), so it rises when the box pads for the keyboard, and shrinks to fit below the status bar. */}
      <KeyboardAvoidingView behavior="padding" style={[styles.fill, styles.end, { paddingTop: top }]}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: alpha.scrim, opacity: anim }]}>
          <Pressable accessibilityLabel="Close" style={styles.fill} onPress={onClose} />
        </Animated.View>
        <Animated.View style={[styles.sheet, { maxHeight: height * maxHeight, transform: [{ translateY }] }]}>
          <View style={styles.head}>
            <Handle />
            {title ? (
              <View style={styles.titleRow}>
                <View style={styles.titles}>
                  <AppText variant="sectionTitle">{title}</AppText>
                  {subtitle ? (
                    <AppText variant="body" color="inkMuted">
                      {subtitle}
                    </AppText>
                  ) : null}
                </View>
                {hideClose ? null : (
                  <IconButton icon="close" tone="muted" size={size.avatarSm} iconSize={size.iconSm + 2} strokeWidth={2.4} accessibilityLabel="Close" onPress={onClose} style={styles.close} />
                )}
              </View>
            ) : null}
          </View>
          <Body
            {...(scroll ? { showsVerticalScrollIndicator: false, style: styles.shrink, contentContainerStyle: [styles.body, { gap, paddingBottom: footer ? spacing.lg : bottom }] } : { style: [styles.body, { gap, paddingBottom: footer ? spacing.lg : bottom }] })}
          >
            {children}
          </Body>
          {footer ? <View style={[styles.footer, { paddingBottom: bottom }]}>{footer}</View> : null}
        </Animated.View>
      </KeyboardAvoidingView>
      <ModalToast />
    </Modal>
  );
}

export type ConfirmSheetProps = {
  visible: boolean;
  onClose: () => void;
  title: string;
  message?: string;
  confirmLabel: string;
  onConfirm: () => void;
  cancelLabel?: string;
  /** Outline button action when it isn't just "close" (e.g. "Leave and release"). */
  onCancel?: () => void;
  /** Greys out the confirm button until a choice is made. */
  confirmDisabled?: boolean;
  subtitle?: string;
  children?: ReactNode;
};

/** Two-button confirmation sheet (log out, remove, cancel booking…). */
export function ConfirmSheet({ visible, onClose, title, subtitle, message, confirmLabel, onConfirm, cancelLabel = 'Cancel', onCancel, confirmDisabled, children }: ConfirmSheetProps) {
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      gap={spacing.ml}
      footer={<SheetButtons cancelLabel={cancelLabel} onCancel={onCancel ?? onClose} label={confirmLabel} onPress={onConfirm} disabled={confirmDisabled} />}
    >
      {message ? (
        <AppText variant="body" color="inkMuted" lineHeight={21}>
          {message}
        </AppText>
      ) : null}
      {children}
    </Sheet>
  );
}

/** Outline cancel + primary action, side by side (sheet footers). */
export function SheetButtons({
  cancelLabel = 'Cancel',
  onCancel,
  cancelDisabled,
  label,
  onPress,
  disabled,
  loading,
}: {
  cancelLabel?: string;
  onCancel: () => void;
  cancelDisabled?: boolean;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
}) {
  return (
    <View style={styles.row}>
      <Button label={cancelLabel} variant="outline" size="md" flex disabled={cancelDisabled} onPress={onCancel} />
      <Button label={label} size="md" flex disabled={disabled} loading={loading} onPress={onPress} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  end: { justifyContent: 'flex-end' },
  shrink: { flexShrink: 1 },
  sheet: {
    flexShrink: 1,
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.x7,
    borderTopRightRadius: radius.x7,
  },
  head: { paddingTop: spacing.ml, paddingHorizontal: gutter, gap: spacing.lg },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.lg, paddingBottom: spacing.xs },
  titles: { flex: 1, minWidth: 0, gap: spacing.xxs, paddingTop: spacing.xs },
  close: { marginTop: -spacing.xxs, marginRight: -spacing.md },
  body: { paddingHorizontal: gutter, paddingTop: spacing.sm },
  footer: { paddingHorizontal: gutter, paddingTop: spacing.lg, borderTopWidth: size.hairline, borderTopColor: colors.hairline, backgroundColor: colors.surface },
  row: { flexDirection: 'row', gap: spacing.ml },
});
