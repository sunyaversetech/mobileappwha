import * as WebBrowser from 'expo-web-browser';
import { APP_SCHEME } from '@/api/config';

/**
 * Opens a Stripe page (owner ID check, payouts setup or dashboard) and waits
 * until it sends the person back to the app or they close it. The return
 * address carries no result: read the outcome from the API afterwards.
 */
export async function openStripe(url: string): Promise<void> {
  await WebBrowser.openAuthSessionAsync(url, `${APP_SCHEME}://stripe-return`);
}
