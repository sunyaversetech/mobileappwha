import { useCallback, useRef, useState } from 'react';
import { ApiError } from '@/api/errors';
import type { Session } from '@/api/services/auth';
import { useToast } from '@/components/ui/Toast';
import { GoogleUnavailableError } from '@/lib/googleSignIn';
import { useAuth } from '@/store/AuthStore';

/**
 * "Continue with Google" for any screen: runs the sign-in, shows what went wrong
 * in a toast, and calls `onSignedIn` once the person is signed in.
 */
export function useGoogleSignIn(onSignedIn?: (session: Session) => void) {
  const { signInWithGoogle } = useAuth();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const running = useRef(false);

  const start = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    try {
      const session = await signInWithGoogle();
      if (session) onSignedIn?.(session);
    } catch (e) {
      if (e instanceof ApiError || e instanceof GoogleUnavailableError) toast(e.message, 'alert');
      else {
        // Native failures (for example a client ID or SHA-1 that doesn't match) have codes, not words.
        if (__DEV__) console.warn('Google sign-in failed', e);
        toast('Couldn’t sign in with Google. Try again, or use your email.', 'alert');
      }
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, [signInWithGoogle, onSignedIn, toast]);

  return { busy, start };
}
