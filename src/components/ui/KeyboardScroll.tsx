import { createContext, useCallback, useContext, useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import { Keyboard, Platform, ScrollView, TextInput, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance, type ScrollViewProps } from 'react-native';
import { spacing } from '@/theme';

/** Room left between the field being typed in and the keyboard. */
const MARGIN = spacing.x10;
/** Wait for the page to finish moving up for the keyboard before measuring. */
const SETTLE_MS = 120;
/** Browsers scroll the focused field into view themselves (and react-native-web has no TextInput.State). */
const NATIVE = Platform.OS !== 'web';

const RevealContext = createContext<(() => void) | null>(null);

/** Fields call this when they gain focus, so the scroll view around them brings them into view. */
export const useRevealOnFocus = () => useContext(RevealContext);

export type KeyboardScrollViewProps = ScrollViewProps & { ref?: Ref<ScrollViewInstance> };

/**
 * A ScrollView that keeps the field being typed in visible above the
 * keyboard: when the keyboard opens, and when focus moves to another field.
 * Works with `Screen` (and `Sheet`), which move their content up for the keyboard.
 */
export function KeyboardScrollView({ ref, onScroll, onLayout, scrollEventThrottle = 16, keyboardShouldPersistTaps = 'handled', children, ...rest }: KeyboardScrollViewProps) {
  const view = useRef<ScrollViewInstance>(null);
  const offset = useRef(0);
  const height = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useImperativeHandle(ref, () => view.current as ScrollViewInstance);

  const reveal = useCallback(() => {
    if (!NATIVE) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const input = TextInput.State.currentlyFocusedInput();
      const scroll = view.current;
      const inner = scroll?.getInnerViewRef();
      if (!input || !scroll || !inner) return;
      // Fails (and does nothing) when the field isn't inside this scroll view.
      input.measureLayout(
        inner,
        (_x, y, _w, h) => {
          const seen = height.current;
          if (y + h + MARGIN > offset.current + seen) scroll.scrollTo({ y: y + Math.min(h, seen - MARGIN * 2) + MARGIN - seen, animated: true });
          else if (y - MARGIN < offset.current) scroll.scrollTo({ y: Math.max(0, y - MARGIN), animated: true });
        },
        () => {},
      );
    }, SETTLE_MS);
  }, []);

  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidShow', reveal);
    return () => {
      clearTimeout(timer.current);
      sub.remove();
    };
  }, [reveal]);

  const scrolled = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    offset.current = e.nativeEvent.contentOffset.y;
    onScroll?.(e);
  };
  const laidOut = (e: LayoutChangeEvent) => {
    height.current = e.nativeEvent.layout.height;
    onLayout?.(e);
  };

  return (
    <RevealContext.Provider value={reveal}>
      <ScrollView ref={view} {...rest} keyboardShouldPersistTaps={keyboardShouldPersistTaps} scrollEventThrottle={scrollEventThrottle} onScroll={scrolled} onLayout={laidOut}>
        {children}
      </ScrollView>
    </RevealContext.Provider>
  );
}
