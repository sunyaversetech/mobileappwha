import { useSave, type SaveKind } from '@/api/hooks/useSaved';
import { IconButton } from '@/components/ui';
import type { SavedPlace } from '@/data/feed';
import { colors, size } from '@/theme';

type Props = {
  id: string;
  title: string;
  /** Events save to the account; businesses stay on the device. */
  kind?: SaveKind;
  /** A business's card for the Saved list. */
  place?: SavedPlace;
  /** Saved state reported by the server for this card. */
  initial?: boolean;
  /** `white` sits on photos; `soft` sits on white headers. */
  tone?: 'white' | 'soft' | 'plain';
  btnSize?: number;
  iconSize?: number;
  elevated?: boolean;
};

/** Heart toggle wired to the saved list, with the design's toast copy. */
export function SaveButton({ id, title, kind = 'event', place, initial, tone = 'white', btnSize = size.touch, iconSize = size.iconMd, elevated }: Props) {
  const { on, toggle } = useSave(id, kind, initial, place);
  return (
    <IconButton
      icon="heart"
      tone={tone === 'soft' ? 'muted' : tone}
      size={btnSize}
      iconSize={iconSize}
      fill={on ? colors.ink : undefined}
      elevated={elevated}
      accessibilityLabel={on ? `Remove ${title} from saved` : `Save ${title}`}
      onPress={toggle}
    />
  );
}
