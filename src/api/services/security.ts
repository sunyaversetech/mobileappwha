import { api } from '../client';
import { devicePlatform, getDeviceId, setTokens } from '../tokens';

/** Privacy & security: the password, two-step verification, passkeys and the data download. */

export type PasskeyInfo = { id: string; name: string; created_at: string; last_used_at: string | null; synced: boolean };

export type Security = {
  email: string;
  /** False for an account made with Google or Apple that hasn't set a password. */
  has_password: boolean;
  two_step: boolean;
  passkeys: PasskeyInfo[];
  /** False until the server is set up for passkeys. */
  passkeys_available: boolean;
};

/** A code was emailed (to `email`, partly hidden); send it back with `challenge_id`. */
export type TwoStepChallenge = { challenge_id: string; email: string };

/** What the phone's passkey prompt takes and returns (WebAuthn JSON); the server makes and checks them. */
export type PasskeyOptions = { challenge_id: string; options: Record<string, unknown> };

const auth = { auth: 'required' } as const;
type TokenAnswer = { accessToken: string; refreshToken: string; expiresIn: number };

export const securityApi = {
  get: () => api.get<Security>('/me/security', undefined, auth),

  /** Changes the password (or sets the first one). Other devices are signed out; this one keeps its session. */
  changePassword: async (current: string | undefined, next: string) => {
    const body = { current_password: current, new_password: next, deviceId: await getDeviceId(), platform: devicePlatform };
    const answer = await api.post<TokenAnswer & { created: boolean }>('/me/password', body, auth);
    await setTokens(answer);
    return answer.created;
  },

  /** Step 1 of turning two-step on: checks the password and emails a code. */
  startTwoStep: (password: string) =>
    api.patch<Security & { pending: TwoStepChallenge | null }>('/me/security', { two_step: true, password }, auth).then((r) => r.pending),
  /** Step 2: the emailed code turns it on. */
  confirmTwoStep: (challengeId: string, code: string) => api.patch<Security>('/me/security', { two_step: true, challenge_id: challengeId, code }, auth),
  turnOffTwoStep: (password: string) => api.patch<Security>('/me/security', { two_step: false, password }, auth),

  passkeyOptions: () => api.post<PasskeyOptions>('/me/passkeys/options', undefined, auth),
  addPasskey: (challengeId: string, response: unknown, name: string) => api.post<Security>('/me/passkeys', { challenge_id: challengeId, response, name }, auth),
  removePasskey: (id: string) => api.del<Security>(`/me/passkeys/${encodeURIComponent(id)}`, undefined, auth),

  /** Emails the person a file of everything WHA holds about them. */
  exportData: () => api.post<{ sent: true; email: string }>('/me/data-export', undefined, auth),
};
