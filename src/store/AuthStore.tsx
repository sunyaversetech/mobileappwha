import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { onSessionEnded } from '@/api/client';
import { ApiError } from '@/api/errors';
import { queryClient } from '@/api/queryClient';
import { authApi, meApi, type AuthUser, type BusinessSummary, type ProfilePatch, type RegisterInput, type Session } from '@/api/services/auth';
import { getTokens } from '@/api/tokens';
import type { TwoStepChallenge } from '@/api/services/security';
import { googleIdToken, googleSignOut } from '@/lib/googleSignIn';
import { getPasskey } from '@/lib/passkeys';
import { unregisterPush } from '@/lib/push';

export type AuthStatus = 'loading' | 'signedOut' | 'signedIn';

type AuthState = {
  status: AuthStatus;
  user: AuthUser | null;
  businesses: BusinessSummary[];
  /** Set when the server refused the account (blocked or deleted). */
  ended: 'ACCOUNT_BLOCKED' | 'ACCOUNT_NOT_FOUND' | null;
};

type Auth = AuthState & {
  /** Signs in, or resolves to a challenge when two-step verification wants the emailed code (`finishTwoStep`). */
  signIn: (email: string, password: string) => Promise<Session | TwoStepChallenge>;
  finishTwoStep: (challengeId: string, code: string) => Promise<Session>;
  /** The phone's passkey prompt, then the backend; null when the person closes the prompt. */
  signInWithPasskey: () => Promise<Session | null>;
  /** Google's account chooser, then the backend; null when the person closes the chooser. */
  signInWithGoogle: () => Promise<Session | null>;
  register: (input: RegisterInput) => Promise<Session>;
  /** Adopts a session obtained elsewhere (social or guest sign-in). */
  adopt: (session: Session) => void;
  signOut: () => Promise<void>;
  /** Re-reads `/me` (after accepting an invite, adding a business, …). */
  reload: () => Promise<Session | null>;
  updateProfile: (patch: ProfilePatch) => Promise<Session>;
  /** Switches between the personal side (null) and one of the person's businesses. */
  setActiveBusiness: (id: string | null) => Promise<void>;
  deleteAccount: () => Promise<void>;
  /** The business currently acted for, when on the business side. */
  activeBusiness: BusinessSummary | null;
};

const Ctx = createContext<Auth | null>(null);
/** How often to retry loading the account after an offline launch. */
const ACCOUNT_RETRY_MS = 15_000;
const SIGNED_OUT: AuthState = { status: 'signedOut', user: null, businesses: [], ended: null };

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ ...SIGNED_OUT, status: 'loading' });

  const apply = useCallback((s: Session) => {
    setState({ status: 'signedIn', user: s.user, businesses: s.businesses, ended: null });
    return s;
  }, []);

  const reload = useCallback(async () => {
    try {
      return apply(await meApi.get());
    } catch (e) {
      if (e instanceof ApiError && e.isAuth) {
        setState({ ...SIGNED_OUT, ended: e.code === 'TOKEN_INVALID' ? null : (e.code as AuthState['ended']) });
        return null;
      }
      throw e;
    }
  }, [apply]);

  // Restore the stored session on launch.
  useEffect(() => {
    let live = true;
    (async () => {
      const tokens = await getTokens();
      if (!tokens) {
        if (live) setState(SIGNED_OUT);
        return;
      }
      try {
        await reload();
      } catch {
        // Offline: keep the session; screens refetch when the network is back.
        if (live) setState((s) => ({ ...s, status: 'signedIn' }));
      }
    })();
    return () => {
      live = false;
    };
  }, [reload]);

  // Launched offline: the session is kept but the account isn't loaded yet. Try again every so often
  // and whenever the app comes back to the foreground, until it loads or the session ends.
  const unloaded = state.status === 'signedIn' && !state.user;
  useEffect(() => {
    if (!unloaded) return;
    const retry = () => void reload().catch(() => undefined);
    const timer = setInterval(retry, ACCOUNT_RETRY_MS);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && retry());
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [unloaded, reload]);

  // The client reports a session the server no longer accepts.
  useEffect(
    () =>
      onSessionEnded((reason) => {
        queryClient.clear();
        setState({ ...SIGNED_OUT, ended: reason === 'TOKEN_INVALID' ? null : reason });
      }),
    [],
  );

  const signIn = useCallback(
    async (email: string, password: string) => {
      const answer = await authApi.login(email, password);
      return 'challenge_id' in answer ? answer : apply(answer);
    },
    [apply],
  );
  const finishTwoStep = useCallback(async (challengeId: string, code: string) => apply(await authApi.twoStep(challengeId, code)), [apply]);
  const signInWithPasskey = useCallback(async () => {
    const { challenge_id, options } = await authApi.passkeyOptions();
    const response = await getPasskey(options);
    return response ? apply(await authApi.passkeyLogin(challenge_id, response)) : null;
  }, [apply]);
  const signInWithGoogle = useCallback(async () => {
    const idToken = await googleIdToken();
    return idToken ? apply(await authApi.social('google', idToken)) : null;
  }, [apply]);
  const register = useCallback(async (input: RegisterInput) => apply(await authApi.register(input)), [apply]);
  const signOut = useCallback(async () => {
    await unregisterPush();
    await authApi.logout();
    await googleSignOut();
    queryClient.clear();
    setState(SIGNED_OUT);
  }, []);
  const updateProfile = useCallback(async (patch: ProfilePatch) => apply(await meApi.update(patch)), [apply]);
  const setActiveBusiness = useCallback(
    async (id: string | null) => {
      apply(await meApi.update({ active_business_id: id }));
      // Business-scoped caches belong to the previous side.
      queryClient.removeQueries({ queryKey: ['biz'] });
    },
    [apply],
  );
  const deleteAccount = useCallback(async () => {
    await unregisterPush();
    await meApi.remove();
    await authApi.logout();
    await googleSignOut();
    queryClient.clear();
    setState(SIGNED_OUT);
  }, []);

  const activeBusiness = useMemo(
    () => state.businesses.find((b) => b.id === state.user?.active_business_id) ?? null,
    [state.businesses, state.user?.active_business_id],
  );

  const value = useMemo<Auth>(
    () => ({ ...state, signIn, finishTwoStep, signInWithPasskey, signInWithGoogle, register, adopt: apply, signOut, reload, updateProfile, setActiveBusiness, deleteAccount, activeBusiness }),
    [state, signIn, finishTwoStep, signInWithPasskey, signInWithGoogle, register, apply, signOut, reload, updateProfile, setActiveBusiness, deleteAccount, activeBusiness],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth must be used inside AuthProvider');
  return v;
}

/** Splits the person's name for forms that ask for first and last separately. */
export function nameParts(user: AuthUser | null) {
  if (!user) return { first: '', last: '' };
  if (user.first_name || user.last_name) return { first: user.first_name ?? '', last: user.last_name ?? '' };
  const [first = '', ...rest] = (user.name ?? '').trim().split(/\s+/);
  return { first, last: rest.join(' ') };
}
