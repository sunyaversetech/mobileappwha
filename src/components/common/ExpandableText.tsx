import { useState } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { AppText, Tap, type AppTextProps } from '@/components/ui';
import { size, type TextVariant } from '@/theme';

/** Web can't count laid-out lines, so it guesses from the length. */
const WEB_CHARS_PER_LINE = 60;

export type ExpandableTextProps = Omit<AppTextProps, 'children' | 'numberOfLines'> & {
  children: string;
  /** Lines shown while collapsed. */
  lines?: number;
  moreLabel?: string;
  lessLabel?: string;
  /** Text style of the "See more" link. */
  linkVariant?: TextVariant;
  linkStyle?: StyleProp<ViewStyle>;
  containerStyle?: StyleProp<ViewStyle>;
};

/** Text cut to a few lines with a "See more" link, which only shows when the text is longer than that. */
export function ExpandableText({ children, lines = 2, moreLabel = 'See more', lessLabel = 'Show less', linkVariant = 'bodySm', linkStyle, containerStyle, style, ...text }: ExpandableTextProps) {
  const [open, setOpen] = useState(false);
  // Counted from an invisible copy laid out in full, as a cut-off text doesn't report its hidden lines on every platform.
  const [measured, setLong] = useState(false);
  const web = Platform.OS === 'web';
  const long = web ? children.length > WEB_CHARS_PER_LINE * lines : measured;
  if (!children.trim()) return null;
  return (
    <View style={containerStyle}>
      <AppText {...text} style={style} numberOfLines={open ? undefined : lines}>
        {children}
      </AppText>
      {web ? null : (
        <AppText
          {...text}
          aria-hidden
          importantForAccessibility="no-hide-descendants"
          pointerEvents="none"
          style={[style, styles.measure]}
          onTextLayout={(e) => setLong(e.nativeEvent.lines.length > lines)}
        >
          {children}
        </AppText>
      )}
      {long ? (
        <Tap onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }} style={[styles.more, linkStyle]}>
          <AppText variant={linkVariant} weight="semibold" color="link">
            {open ? lessLabel : moreLabel}
          </AppText>
        </Tap>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  measure: { position: 'absolute', left: 0, right: 0, top: 0, opacity: 0 },
  more: { alignSelf: 'flex-start', minHeight: size.chipXs, justifyContent: 'center' },
});
