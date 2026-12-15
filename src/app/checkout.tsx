import { useState } from 'react';
import { router } from 'expo-router';
import { useTicketOrder } from '@/api/hooks/useTicketOrder';
import { ContactDetails, EMPTY_GUEST, guestProblem } from '@/components/common/ContactDetails';
import { FlowHeader, HoldExpired } from '@/components/common/FlowHeader';
import { LoadScreen } from '@/components/common/LoadState';
import { Button, CheckRow, ConfirmSheet, Screen, ScrollBody, StickyFooter, useToast } from '@/components/ui';
import { cartLines, fmtMoney, type EventInfo } from '@/data/events';
import { useCountdown } from '@/lib/useCountdown';
import { useApp } from '@/store/AppStore';
import { useAuth } from '@/store/AuthStore';
import { colors, spacing } from '@/theme';

/** Step 2 of 3: contact details for the order, signed in or as a guest (Checkout). */
export default function Checkout() {
  const { event } = useTicketOrder();
  if (!event.data) return <LoadScreen skeleton="form" query={event} title="Your details" />;
  return <CheckoutBody info={event.data} />;
}

function CheckoutBody({ info }: { info: EventInfo }) {
  const ev = info.ev;
  const { order, setOrder, release } = useTicketOrder();
  const { signedIn } = useApp();
  const { signOut } = useAuth();
  const toast = useToast();
  const lines = cartLines(info, order.qty);
  const hold = useCountdown(order.holdUntil);
  const [guest, setGuest] = useState(order.guest ?? EMPTY_GUEST);
  const [saveDetails, setSaveDetails] = useState(order.saveDetails ?? true);
  const [optIn, setOptIn] = useState(order.follow ?? true);
  const [leave, setLeave] = useState(false);

  const leaveNow = () => {
    setLeave(false);
    release();
    router.dismissTo(`/event/${ev.key}`);
  };

  const next = () => {
    const problem = signedIn ? null : guestProblem(guest);
    if (problem) return toast(problem, 'alert');
    setOrder({ ...order, guest: signedIn ? undefined : guest, saveDetails, follow: optIn });
    router.push('/payment');
  };

  return (
    <Screen background={colors.surfaceSoft}>
      <FlowHeader title="Your details" timer={hold.over ? undefined : hold.label} onClose={() => setLeave(true)} step={{ n: 2, of: 3, label: 'Your details' }} />
      <ScrollBody padBottom={spacing.x6} gap={spacing.x3}>
        {hold.over ? <HoldExpired onRetry={() => router.dismissTo(`/tickets/${ev.key}`)} /> : null}
        <ContactDetails
          signedIn={signedIn}
          onSignIn={() => router.push('/auth')}
          onSignOut={() => void signOut()}
          saveDetails={saveDetails}
          onSaveDetails={setSaveDetails}
          guest={guest}
          onGuest={setGuest}
        />
        {signedIn && info.organiser.id ? <CheckRow checked={optIn} onChange={setOptIn}>{`Send me updates about events from ${info.organiser.name}.`}</CheckRow> : null}
      </ScrollBody>
      <StickyFooter caption={lines.map((l) => `${l.n} × ${l.name}`).join(', ')} total={fmtMoney(order.pricing?.ticketTotal ?? lines.reduce((a, l) => a + l.amt, 0))} shadow>
        <Button label="Continue" size="md" elevated disabled={hold.over} onPress={next} />
      </StickyFooter>
      <ConfirmSheet
        visible={leave}
        onClose={() => setLeave(false)}
        title="Leave checkout?"
        message="Your details won’t be saved and your held tickets will be released."
        cancelLabel="Keep booking"
        confirmLabel="Leave"
        onConfirm={leaveNow}
      />
    </Screen>
  );
}
