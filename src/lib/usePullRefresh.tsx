import { useState } from 'react';
import { RefreshControl } from 'react-native';
import { colors } from '@/theme';

/** A pull-to-refresh control that refetches the given queries (pass as `refreshControl`). */
export function usePullRefresh(...queries: { refetch: () => Promise<unknown> }[]) {
  const [pulling, setPulling] = useState(false);
  const onRefresh = async () => {
    setPulling(true);
    await Promise.allSettled(queries.map((q) => q.refetch()));
    setPulling(false);
  };
  return <RefreshControl refreshing={pulling} onRefresh={onRefresh} tintColor={colors.inkMuted} />;
}
