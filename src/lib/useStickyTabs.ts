import { useRef, useState } from 'react';
import type { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent, ScrollViewInstance } from 'react-native';

/**
 * Scroll state for hero detail pages (EventDetail, TeamProvider): the top bar turns solid
 * after `solidAt`, the tab bar pins under it, and named sections can be scrolled to.
 * Record offsets with `onLayout={(e) => setPos('tabs' | 'content' | <section>, e)}`.
 */
export function useStickyTabs(barH: number, solidAt: number) {
  const scroll = useRef<ScrollViewInstance>(null);
  const pos = useRef<Record<string, number>>({});
  const [solid, setSolid] = useState(false);
  const [pinned, setPinned] = useState(false);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    if (y > solidAt !== solid) setSolid(y > solidAt);
    const pin = y >= (pos.current.tabs ?? Infinity) - barH;
    if (pin !== pinned) setPinned(pin);
  };
  const setPos = (k: string, e: LayoutChangeEvent) => {
    pos.current[k] = e.nativeEvent.layout.y;
  };
  /** Keep the pinned tabs where they are when the tab content changes. */
  const keepTabs = () => {
    if (pinned) scroll.current?.scrollTo({ y: (pos.current.tabs ?? 0) - barH, animated: false });
  };
  /** Scroll so a section inside the tab content sits under the bar (and `below`, e.g. the pinned tabs). */
  const scrollToSection = (k: string, below = 0) => {
    scroll.current?.scrollTo({ y: (pos.current.content ?? 0) + (pos.current[k] ?? 0) - barH - below, animated: true });
  };

  return { scroll, solid, pinned, onScroll, setPos, keepTabs, scrollToSection };
}
