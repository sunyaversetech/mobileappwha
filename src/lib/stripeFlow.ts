import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';

/**
 * The address Stripe sends the owner back to, as this copy of the app can
 * receive it: whamobile://stripe-return in a build, exp://…/--/stripe-return in
 * Expo Go, http://…/stripe-return in a browser. Sent to the API as `return_to`
 * when asking for a Stripe page.
 */
export function stripeReturnUrl(): string {
  return Linking.createURL('stripe-return');
}

/**
 * Opens a Stripe page (owner ID check, payouts setup or dashboard) and waits
 * until it sends the person back to the app or they close it. The return
 * address carries no result: read the outcome from the API afterwards.
 */
export async function openStripe(url: string): Promise<void> {
  await WebBrowser.openAuthSessionAsync(url, stripeReturnUrl());
}
