import { IconButton, useToast } from '@/components/ui';
import { useApp } from '@/store/AppStore';
import { colors, size } from '@/theme';

type Props = {
  id: string;
  title: string;
  /** `white` sits on photos; `soft` sits on white headers. */
  tone?: 'white' | 'soft' | 'plain';
  btnSize?: number;
  iconSize?: number;
};

/** Heart toggle wired to the saved list, with the design's toast copy. */
export function SaveButton({ id, title, tone = 'white', btnSize = size.touch, iconSize = size.iconMd }: Props) {
  const { saved, toggleSaved } = useApp();
  const toast = useToast();
  const on = !!saved[id];
  return (
    <IconButton
      icon="heart"
      tone={tone === 'soft' ? 'muted' : tone}
      size={btnSize}
      iconSize={iconSize}
      fill={on ? colors.ink : undefined}
      accessibilityLabel={on ? `Remove ${title} from saved` : `Save ${title}`}
      onPress={() => {
        const next = toggleSaved(id);
        toast(next ? 'Saved to your list' : 'Removed from saved', next ? 'heart' : 'check');
      }}
    />
  );
}
