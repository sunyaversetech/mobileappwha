import { useState } from 'react';
import { router } from 'expo-router';
import { ConfirmSheet } from '@/components/ui';
import { useCountdown } from '@/lib/useCountdown';
import { useApp } from '@/store/AppStore';
import { FlowHeader, HoldExpired } from './FlowHeader';

const STEPS = ['Services', 'Professional', 'Time', 'Review', 'Payment'];

export type BookingHeaderProps = {
  title: string;
  /** 2–5: Professional, Time, Review, Payment. */
  step: number;
  /** Show the slot-hold timer (Review and Pay). */
  hold?: boolean;
};

/**
 * Header for the service booking steps (TeamPro, TeamTime, BookReview, BookPay): back, title,
 * slot timer, step progress, and the "Leave this booking?" confirm behind the close button.
 */
export function BookingHeader({ title, step, hold }: BookingHeaderProps) {
  const { booking, setBooking } = useApp();
  const timer = useCountdown(hold ? booking.holdUntil : undefined);
  const [leave, setLeave] = useState(false);
  return (
    <>
      <FlowHeader title={title} timer={hold && !timer.over ? timer.label : undefined} onClose={() => setLeave(true)} step={{ n: step, of: STEPS.length, label: STEPS[step - 1] }} />
      <ConfirmSheet
        visible={leave}
        onClose={() => setLeave(false)}
        title="Leave this booking?"
        message="Your selections won’t be saved and your time slot will be released."
        cancelLabel="Keep booking"
        confirmLabel="Leave"
        onConfirm={() => {
          setLeave(false);
          setBooking({ holdUntil: undefined, lockId: undefined, slot: undefined });
          router.dismissTo({ pathname: '/provider/[id]', params: { id: booking.businessId } });
        }}
      />
    </>
  );
}

/** "Time's up" banner on Review and Pay once the held slot runs out. */
export function SlotExpired() {
  const { booking } = useApp();
  const timer = useCountdown(booking.holdUntil);
  if (!booking.holdUntil || !timer.over) return null;
  return <HoldExpired message="Time’s up, so your slot was released." onRetry={() => router.dismissTo('/book/time')} />;
}
