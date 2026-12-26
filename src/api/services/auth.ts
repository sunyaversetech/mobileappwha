import { appendImage, type PickedImage } from '@/lib/pickImage';
import { api } from '../client';
import { devicePlatform, getDeviceId, setTokens, clearTokens, getTokens } from '../tokens';
import type { PasskeyOptions, TwoStepChallenge } from './security';

/** The signed-in person, as every auth route and `/me` return it. */
export type AuthUser = {
  id: string;
  email: string;
  name?: string;
  first_name?: string;
  last_name?: string;
  marketing_opt_in?: boolean;
  image?: string;
  category: 'user' | 'business' | 'super-admin';
  business_name?: string;
  city_name?: string;
  location?: string;
  phone_number?: string;
  emailVerified?: string | null;
  isblocked: boolean;
  verified: boolean;
  googleId?: string | null;
  appleId?: string | null;
  active_business_id?: string | null;
};

export type BusinessStatus = 'draft' | 'in_review' | 'live' | 'rejected';
export type BusinessRole = 'owner' | 'admin' | 'staff';

/** One business the person belongs to. */
export type BusinessSummary = {
  id: string;
  name: string;
  slug: string | null;
  image: string | null;
  role: BusinessRole;
  status: BusinessStatus;
  mode: 'venue' | 'mobile';
  booking_model: 'book' | 'listed';
  city: string | null;
  categories: string[];
  legacy: boolean;
};

export type Session = { user: AuthUser; businesses: BusinessSummary[] };
type TokenAnswer = { accessToken: string; refreshToken: string; expiresIn: number };
type SignInAnswer = TokenAnswer & Session;

async function device() {
  return { deviceId: await getDeviceId(), platform: devicePlatform };
}

async function keep(answer: SignInAnswer): Promise<Session> {
  await setTokens(answer);
  return { user: answer.user, businesses: answer.businesses ?? [] };
}

export type RegisterInput = {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  marketing_opt_in: boolean;
};

export const authApi = {
  /** Signs in, or answers with a challenge when the account has two-step verification on (a code was emailed). */
  login: async (email: string, password: string): Promise<Session | TwoStepChallenge> => {
    const answer = await api.post<SignInAnswer | (TwoStepChallenge & { two_step_required: true })>('/auth/login', { email: email.trim().toLowerCase(), password, ...(await device()) }, { auth: 'none' });
    if ('two_step_required' in answer) return { challenge_id: answer.challenge_id, email: answer.email };
    return keep(answer);
  },
  /** Finishes a two-step sign-in with the emailed code. */
  twoStep: async (challengeId: string, code: string) =>
    keep(await api.post<SignInAnswer>('/auth/two-step', { challenge_id: challengeId, code, ...(await device()) }, { auth: 'none' })),
  resendTwoStep: (challengeId: string) => api.post<TwoStepChallenge>('/auth/two-step/resend', { challenge_id: challengeId }, { auth: 'none' }),

  /** Passkey sign-in: the server's challenge, then the phone's answer to it. */
  passkeyOptions: () => api.post<PasskeyOptions>('/auth/passkey/options', undefined, { auth: 'none' }),
  passkeyLogin: async (challengeId: string, response: unknown) =>
    keep(await api.post<SignInAnswer>('/auth/passkey', { challenge_id: challengeId, response, ...(await device()) }, { auth: 'none' })),

  /** Sends the 6-digit code that must be confirmed before registering. */
  sendEmailCode: (email: string) => api.post<{ sent: true }>('/auth/email-code', { email: email.trim().toLowerCase() }, { auth: 'none' }),
  verifyEmailCode: (email: string, code: string) =>
    api.post<{ verified: true }>('/auth/email-code/verify', { email: email.trim().toLowerCase(), code }, { auth: 'none' }),

  /** Creates the account. Falls back to logging in when the server made the account but issued no tokens. */
  register: async (input: RegisterInput): Promise<Session> => {
    const body = { ...input, email: input.email.trim().toLowerCase(), accept_terms: true, ...(await device()) };
    const answer = await api.post<SignInAnswer | { user: AuthUser; tokens: null }>('/auth/register', body, { auth: 'none' });
    if ('accessToken' in answer) return keep(answer);
    const session = await authApi.login(input.email, input.password);
    // A brand-new account can't have two-step on.
    if ('challenge_id' in session) throw new Error('Account created. Please log in.');
    return session;
  },

  forgotPassword: (email: string) => api.post<{ message: string }>('/auth/forgot-password', { email: email.trim().toLowerCase() }, { auth: 'none' }),
  verifyResetCode: (email: string, code: string) =>
    api.post<{ message: string }>('/auth/verify-reset-code', { email: email.trim().toLowerCase(), code }, { auth: 'none' }),
  resetPassword: (email: string, code: string, password: string) =>
    api.post<{ message: string }>('/auth/reset-password', { email: email.trim().toLowerCase(), code, password }, { auth: 'none' }),

  /** Google or Apple sign-in with an ID token from the platform SDK. */
  social: async (provider: 'google' | 'apple', idToken: string, name?: string) =>
    keep(await api.post<SignInAnswer>('/auth/social', { provider, idToken, name, ...(await device()) }, { auth: 'none' })),

  /** Guest identity for checkout without an account. */
  guest: async (name: string, email: string, phone: string) => {
    const answer = await api.post<TokenAnswer & { user: AuthUser }>('/auth/guest', { name, email, phone, ...(await device()) }, { auth: 'none' });
    await setTokens(answer);
    return { user: answer.user, businesses: [] } as Session;
  },

  /** Revokes the refresh token on the server (best effort) and forgets it here. */
  logout: async () => {
    const tokens = await getTokens();
    if (tokens) await api.post('/auth/logout', { refreshToken: tokens.refreshToken }, { auth: 'none' }).catch(() => undefined);
    await clearTokens();
  },
};

export type ProfilePatch = Partial<{
  first_name: string;
  last_name: string;
  phone_number: string;
  marketing_opt_in: boolean;
  active_business_id: string | null;
}>;

export const meApi = {
  get: () => api.get<Session>('/me', undefined, { auth: 'required' }),
  update: (patch: ProfilePatch) => api.patch<Session>('/me', patch, { auth: 'required' }),
  /** Uploads a new profile photo; resolves to its URL. */
  uploadPhoto: async (img: PickedImage) => {
    const form = new FormData();
    await appendImage(form, 'file', img);
    const res = await api.post<{ data: { url: string } }>('/api/upload-profile-pic', form, { auth: 'required' });
    return res.data.url;
  },
  /** Anonymises the account; the caller then clears the session. */
  remove: () => api.del<{ success: true }>('/me', undefined, { auth: 'required' }),
};
