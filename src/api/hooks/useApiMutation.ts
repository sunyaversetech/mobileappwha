import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { useToast } from '@/components/ui';
import { errorMessage } from '../errors';

type Options<TData, TVars> = {
  /** Toast shown on success (string, or built from the answer). */
  success?: string | ((data: TData, vars: TVars) => string | null);
  /** Query keys to refetch after success (in the background). */
  invalidate?: QueryKey[];
  onSuccess?: (data: TData, vars: TVars) => void;
  /** Return true to handle the error yourself (no toast). */
  onError?: (e: unknown, vars: TVars) => boolean | void;
};

/**
 * `useMutation` with the app's conventions: the server's message as a toast on
 * failure, an optional success toast, and cache invalidation.
 */
export function useApiMutation<TData, TVars = void>(fn: (vars: TVars) => Promise<TData>, opts: Options<TData, TVars> = {}) {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation<TData, unknown, TVars>({
    mutationFn: fn,
    onSuccess: (data, vars) => {
      // Refetch in the background: one slow list must not keep the save button spinning.
      for (const queryKey of opts.invalidate ?? []) void qc.invalidateQueries({ queryKey });
      const msg = typeof opts.success === 'function' ? opts.success(data, vars) : opts.success;
      if (msg) toast(msg);
      opts.onSuccess?.(data, vars);
    },
    onError: (e, vars) => {
      if (opts.onError?.(e, vars)) return;
      toast(errorMessage(e), 'alert');
    },
  });
}
