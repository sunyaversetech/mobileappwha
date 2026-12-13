import type { ReactNode } from 'react';
import type { SheetParams } from './index';

/** The web build can't show Stripe's native payment sheet. */
export function PaymentsProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

export async function presentPayment(_p: SheetParams): Promise<boolean> {
  throw new Error('Payments are available in the WHA mobile app.');
}

export const paymentsAvailable = false;
