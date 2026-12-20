import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { errorMessage } from '@/api/errors';
import { AppText, Button, Header, Icon, Screen } from '@/components/ui';
import { size, spacing, type IconName } from '@/theme';
import { Skeleton, type SkeletonKind } from './Skeleton';

export type QueryLike = { isPending: boolean; isError: boolean; error: unknown; refetch: () => unknown; fetchStatus?: 'fetching' | 'paused' | 'idle' };

/** Waiting for a first answer. A disabled query (e.g. signed out) is not loading. */
const loading = (q: QueryLike) => q.isPending && q.fetchStatus !== 'idle';

/** Several queries as one: loading while any loads, failed if any failed, retry refetches all. */
export function combineQueries(...qs: QueryLike[]): QueryLike {
  const failed = qs.find((q) => q.isError);
  return {
    isPending: qs.some(loading),
    isError: !!failed,
    error: failed?.error ?? null,
    refetch: () => Promise.allSettled(qs.map((q) => q.refetch())),
    fetchStatus: qs.some(loading) ? 'fetching' : 'idle',
  };
}

export type LoadStateProps = {
  query: QueryLike;
  /** Rendered once the data is there. */
  children: ReactNode;
  /** Shown instead of children when the data is empty. */
  empty?: { when: boolean; icon?: IconName; title: string; body?: string; action?: ReactNode };
  /** The shape shown while loading (rows by default). */
  skeleton?: SkeletonKind;
  /** How many rows, cards or chips the skeleton draws. */
  skeletonCount?: number;
  style?: StyleProp<ViewStyle>;
};

/** Loading skeleton, error with retry, or empty message around a query's content. */
export function LoadState({ query, children, empty, skeleton = 'rows', skeletonCount, style }: LoadStateProps) {
  if (loading(query)) return <Skeleton kind={skeleton} count={skeletonCount} />;
  if (query.isError) return <ErrorNote error={query.error} onRetry={() => query.refetch()} style={style} />;
  if (empty?.when) return <EmptyNote icon={empty.icon} title={empty.title} body={empty.body} action={empty.action} style={style} />;
  return <>{children}</>;
}

/** Whole screen with a back header while a detail page loads (shaped like the page) or fails. */
export function LoadScreen({ query, title = '', skeleton = 'list', skeletonCount }: { query: QueryLike; title?: string; skeleton?: SkeletonKind; skeletonCount?: number }) {
  return (
    <Screen>
      <Header title={title} />
      {loading(query) ? (
        <Skeleton kind={skeleton} count={skeletonCount} padded />
      ) : (
        <LoadState query={query} style={styles.full}>
          {null}
        </LoadState>
      )}
    </Screen>
  );
}

export function ErrorNote({ error, onRetry, style }: { error: unknown; onRetry?: () => void; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.center, style]}>
      <Icon name="alert" size={size.iconXl} color="inkFaint" />
      <AppText variant="body" color="inkMuted" align="center">
        {errorMessage(error)}
      </AppText>
      {onRetry ? <Button label="Try again" variant="secondary" size="sm" onPress={onRetry} /> : null}
    </View>
  );
}

export function EmptyNote({ icon = 'sparkle', title, body, action, style }: { icon?: IconName; title: string; body?: string; action?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.center, style]}>
      <Icon name={icon} size={size.iconXl} color="inkFaint" />
      <AppText variant="rowTitle" align="center">
        {title}
      </AppText>
      {body ? (
        <AppText variant="body" color="inkMuted" align="center">
          {body}
        </AppText>
      ) : null}
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  full: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center', gap: spacing.lg, paddingVertical: spacing.x10, paddingHorizontal: spacing.x6 },
});
