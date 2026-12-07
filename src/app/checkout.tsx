import { useState } from 'react';
import { router } from 'expo-router';
import { ContactDetails } from '@/components/common/ContactDetails';
import { FlowHeader, HoldExpired } from '@/components/common/FlowHeader';
import { Button, CheckRow, ConfirmSheet, Screen, ScrollBody, StickyFooter } from '@/components/ui';
import { eventById, events } from '@/data/catalog';
import { cartLines, eventInfo, fmtMoney } from '@/data/events';
import { useCountdown } from '@/lib/useCountdown';
import { useApp } from '@/store/AppStore';
import { colors, spacing } from '@/theme';

/** Step 2 of 3: contact details for the order, signed in or as a guest (Checkout). */
export default function Checkout() {
  const { order, setOrder } = useApp();
  const ev = eventById(order.eventId) ?? events[0];
  const info = eventInfo(ev);
  const lines = cartLines(info, order.qty);
  const hold = useCountdown(order.holdUntil);
  const [signedIn, setSignedIn] = useState(true);
  const [saveDetails, setSaveDetails] = useState(true);
  const [optIn, setOptIn] = useState(true);
  const [leave, setLeave] = useState(false);

  const leaveNow = () => {
    setLeave(false);
    setOrder({ ...order, holdUntil: undefined });
    router.dismissTo(`/event/${ev.id}`);
  };

  return (
    <Screen background={colors.surfaceSoft}>
      <FlowHeader title="Your details" timer={hold.over ? undefined : hold.label} onClose={() => setLeave(true)} step={{ n: 2, of: 3, label: 'Your details' }} />
      <ScrollBody padBottom={spacing.x6} gap={spacing.x3}>
        {hold.over ? <HoldExpired onRetry={() => router.dismissTo(`/tickets/${ev.id}`)} /> : null}
        <ContactDetails signedIn={signedIn} onSignIn={() => setSignedIn(true)} onSignOut={() => setSignedIn(false)} saveDetails={saveDetails} onSaveDetails={setSaveDetails} />
        <CheckRow checked={optIn} onChange={setOptIn}>{`Send me updates about events from ${info.organiser.name}.`}</CheckRow>
      </ScrollBody>
      <StickyFooter caption={lines.map((l) => `${l.n} × ${l.name}`).join(', ')} total={fmtMoney(lines.reduce((a, l) => a + l.amt, 0))} shadow>
        <Button label="Continue" size="md" elevated disabled={hold.over} onPress={() => router.push('/payment')} />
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
