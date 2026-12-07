import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { colors, motion, radius, shadows, size, spacing, type IconName } from '@/theme';
import { AppText } from './AppText';
import { Icon } from './Icon';
import { useBottomInset } from './Screen';

type ToastMsg = { text: string; icon?: IconName; id: number };
const ToastCtx = createContext<(text: string, icon?: IconName) => void>(() => {});

/** Show a short dark toast above the tab bar: `const toast = useToast(); toast('Saved')`. */
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<ToastMsg | null>(null);
  const [anim] = useState(() => new Animated.Value(0));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bottom = useBottomInset(size.navBar + spacing.x8);

  const show = useCallback((text: string, icon: IconName = 'check') => {
    setMsg({ text, icon, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!msg) return;
    anim.setValue(0);
    Animated.timing(anim, { toValue: 1, duration: motion.fast, useNativeDriver: true }).start();
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      Animated.timing(anim, { toValue: 0, duration: motion.fast, useNativeDriver: true }).start(() => setMsg(null));
    }, motion.toast);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [msg, anim]);

  return (
    <ToastCtx.Provider value={show}>
      {children}
      {msg ? (
        <View pointerEvents="none" style={[styles.wrap, { bottom }]}>
          <Animated.View style={[styles.toast, { opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }]}>
            {msg.icon ? <Icon name={msg.icon} size={size.icon} color="onPrimary" strokeWidth={2.6} /> : null}
            <AppText variant="body" weight="semibold" color="onPrimary">
              {msg.text}
            </AppText>
          </Animated.View>
        </View>
      ) : null}
    </ToastCtx.Provider>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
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
