import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, motion, radius, shadows, size, spacing, type IconName } from '@/theme';
import { AppText } from './AppText';
import { Icon } from './Icon';
import { useBottomInset, useTopInset } from './Screen';

type ToastMsg = { text: string; icon?: IconName; id: number };
const ToastCtx = createContext<(text: string, icon?: IconName) => void>(() => {});
/** The current toast, and a way for a modal (which covers the app's own toast) to show it instead. */
const LayerCtx = createContext<{ msg: ToastMsg | null; anim: Animated.Value; host: () => () => void } | null>(null);

/** Show a short dark toast above the tab bar: `const toast = useToast(); toast('Saved')`. */
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<ToastMsg | null>(null);
  const [anim] = useState(() => new Animated.Value(0));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bottom = useBottomInset(size.navBar + spacing.x8);
  // Open sheets (modals) showing the toast themselves.
  const [hosts, setHosts] = useState(0);
  const host = useCallback(() => {
    setHosts((n) => n + 1);
    return () => setHosts((n) => n - 1);
  }, []);
  const layer = useMemo(() => ({ msg, anim, host }), [msg, anim, host]);

  const show = useCallback((text: string, icon: IconName = 'check') => {
    setMsg({ text, icon, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!msg) return;
    anim.setValue(0);
    Animated.timing(anim, { toValue: 1, duration: motion.fast, useNativeDriver: true }).start();
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      Animated.timing(anim, { toValue: 0, duration: motion.fast, useNativeDriver: true }).start(({ finished }) => finished && setMsg(null));
    }, motion.toast);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [msg, anim]);

  return (
    <ToastCtx.Provider value={show}>
      <LayerCtx.Provider value={layer}>
        {children}
        {msg && hosts === 0 ? <ToastView msg={msg} anim={anim} style={{ bottom }} /> : null}
      </LayerCtx.Provider>
    </ToastCtx.Provider>
  );
}

/** The toast inside a modal (bottom sheets), near the top, as a modal covers the app's own toast. */
export function ModalToast() {
  const layer = useContext(LayerCtx);
  const host = layer?.host;
  const top = useTopInset(spacing.md);
  useEffect(() => host?.(), [host]);
  return layer?.msg ? <ToastView msg={layer.msg} anim={layer.anim} style={{ top }} /> : null;
}

function ToastView({ msg, anim, style }: { msg: ToastMsg; anim: Animated.Value; style: StyleProp<ViewStyle> }) {
  return (
    <View pointerEvents="none" style={[styles.wrap, style]}>
      <Animated.View style={[styles.toast, { opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }]}>
        {msg.icon ? <Icon name={msg.icon} size={size.icon} color="onPrimary" strokeWidth={2.6} /> : null}
        <AppText variant="body" weight="semibold" color="onPrimary" style={styles.text}>
          {msg.text}
        </AppText>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: spacing.x6 },
  text: { flexShrink: 1 },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: size.buttonMd - 4,
    paddingHorizontal: spacing.x3,
    borderRadius: radius.x7,
    backgroundColor: colors.surfaceDark,
    ...shadows.raised,
  },
});
