import type { ReactNode } from 'react';
import { StripeProvider, initPaymentSheet, presentPaymentSheet, PaymentSheetError } from '@stripe/stripe-react-native';
import Constants from 'expo-constants';
import * as Linking from 'expo-linking';

/**
 * Card payments through Stripe's PaymentSheet (cards, Apple Pay, Google Pay).
 * Needs `EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY`. The web build uses `index.web.tsx`.
 */

const PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? '';
const MERCHANT = 'What’s Happening Australia';
// Bank and wallet redirects come back to the app: exp://… in Expo Go, whamobile://… in a build.
const URL_SCHEME = Constants.appOwnership === 'expo' ? Linking.createURL('/--/') : Linking.createURL('');
const RETURN_URL = Linking.createURL('stripe-redirect');

export function PaymentsProvider({ children }: { children: ReactNode }) {
  return (
    <StripeProvider publishableKey={PUBLISHABLE_KEY} urlScheme={URL_SCHEME}>
      <>{children}</>
    </StripeProvider>
  );
}

export type SheetParams = {
  /** PaymentIntent secret (pay now) or SetupIntent secret (save a card). */
  clientSecret: string;
  mode?: 'payment' | 'setup';
  /** Show the person's saved cards. */
  customerId?: string;
  ephemeralKey?: string;
};

/** Opens the payment sheet. Resolves `true` when paid/saved, `false` when the person closed it. */
export async function presentPayment({ clientSecret, mode = 'payment', customerId, ephemeralKey }: SheetParams): Promise<boolean> {
  if (!PUBLISHABLE_KEY) throw new Error('Payments aren’t set up in this build (EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY is missing).');
  const customer = customerId && ephemeralKey ? { customerId, customerEphemeralKeySecret: ephemeralKey } : {};
  const intent = mode === 'setup' ? { setupIntentClientSecret: clientSecret } : { paymentIntentClientSecret: clientSecret };
  const init = await initPaymentSheet({
    merchantDisplayName: MERCHANT,
    returnURL: RETURN_URL,
    googlePay: { merchantCountryCode: 'AU', testEnv: __DEV__ },
    ...customer,
    ...intent,
  });
  if (init.error) throw new Error(init.error.message);
  const res = await presentPaymentSheet();
  if (res.error) {
    if (res.error.code === PaymentSheetError.Canceled) return false;
    throw new Error(res.error.message);
  }
  return true;
}

export const paymentsAvailable = PUBLISHABLE_KEY.length > 0;
