import { useState, type ReactNode } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { openMaps } from '@/lib/links';
import { AppText, Avatar, Button, IconButton, Sheet, TextField, useToast } from '@/components/ui';
import { colors, radius, size, spacing, type IconName } from '@/theme';
import { DealCode } from './DealCode';
import { ReasonList } from './ReasonList';
import { SuccessNote } from './SuccessNote';
import { TileRow } from './TileRow';

const initials = (name: string) =>
  name
    .split(' ')
    .filter((w) => /^[A-Za-z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

/* ---------- Calendar ---------- */

export type CalendarOption = { label: string; icon: IconName; sub?: string };

export const CALENDAR_APPS: CalendarOption[] = [
  { label: 'Apple Calendar', icon: 'calendar' },
  { label: 'Google Calendar', icon: 'calendarCheck' },
  { label: 'Outlook', icon: 'mail' },
  { label: 'Download .ics file', icon: 'download' },
];

/** Calendar apps with the account each one uses (tickets and bookings). */
export const CALENDAR_ACCOUNTS: CalendarOption[] = CALENDAR_APPS.map((o, i) => ({ ...o, sub: ['iCloud', 'Your Google account', 'Microsoft account', 'Any calendar app'][i] }));

/** Calendar name to show in "Remove from …" copy. */
export const calendarName = (label: string) => (label.startsWith('Download') ? 'your calendar' : label);

/** "Add to calendar" picker (event, ticket and booking pages). */
export function CalendarSheet({ visible, onClose, when, onPick, options = CALENDAR_APPS }: { visible: boolean; onClose: () => void; when: string; onPick: (name: string) => void; options?: CalendarOption[] }) {
  return <OptionSheet visible={visible} onClose={onClose} title="Add to calendar" intro={when} options={options.map((o) => ({ ...o, onPress: () => onPick(calendarName(o.label)) }))} />;
}

/* ---------- Generic option list ---------- */

export type SheetOption = { label: string; icon: IconName; sub?: string; onPress: () => void };

/** Title, intro and a list of icon rows (wallet, directions, share, downloads). `boxed` draws bordered cards. */
export function OptionSheet({ visible, onClose, title, intro, options, boxed, children }: { visible: boolean; onClose: () => void; title: string; intro?: string; options: SheetOption[]; boxed?: boolean; children?: ReactNode }) {
  return (
    <Sheet visible={visible} onClose={onClose} title={title} gap={spacing.lg}>
      {intro ? (
        <AppText variant="body" color="inkMuted" lineHeight={21}>
          {intro}
        </AppText>
      ) : null}
      {children}
      <View style={boxed ? styles.boxed : undefined}>
        {options.map((o, i) => (
          <TileRow key={o.label} icon={o.icon} title={o.label} sub={o.sub} boxed={boxed} chevron={!boxed} last={boxed || i === options.length - 1} onPress={o.onPress} />
        ))}
      </View>
    </Sheet>
  );
}

/* ---------- Directions ---------- */

/** Apple Maps, Google Maps or copy the address. */
export function DirectionsSheet({ visible, onClose, place, address }: { visible: boolean; onClose: () => void; place: string; address: string }) {
  const toast = useToast();
  return (
    <OptionSheet
      visible={visible}
      onClose={onClose}
      title="Get directions"
      intro={`${place} · ${address}`}
      options={[
        { label: 'Apple Maps', sub: 'Driving, walking or transit', icon: 'directions', onPress: () => (onClose(), openMaps(address, 'apple')) },
        { label: 'Google Maps', sub: 'Driving, walking or transit', icon: 'pin', onPress: () => (onClose(), openMaps(address, 'google')) },
        {
          label: 'Copy address',
          sub: address,
          icon: 'copy',
          onPress: async () => {
            onClose();
            await Clipboard.setStringAsync(address);
            toast('Address copied', 'copy');
          },
        },
      ]}
    />
  );
}

/* ---------- Tax invoice ---------- */

export type InvoiceSheetProps = { visible: boolean; onClose: () => void; refNo: string; total: string; issued: string; billedTo: string; email: string; onDone: () => void };

/** Invoice summary with Download PDF / Email it to me. */
export function InvoiceSheet({ visible, onClose, refNo, total, issued, billedTo, email, onDone }: InvoiceSheetProps) {
  const pick = () => {
    onDone();
    onClose();
  };
  return (
    <OptionSheet
      visible={visible}
      onClose={onClose}
      title="Tax invoice"
      boxed
      options={[
        { label: 'Download PDF', sub: 'Save to your phone', icon: 'document', onPress: pick },
        { label: 'Email it to me', sub: email, icon: 'mail', onPress: pick },
      ]}
    >
      <View style={styles.invoice}>
        {[
          ['Invoice no.', `INV-${refNo}`],
          ['Issued', issued],
          ['Total incl. GST', total],
          ['Billed to', billedTo],
        ].map(([l, v]) => (
          <View key={l} style={styles.kv}>
            <AppText variant="body" color="inkMuted">
              {l}
            </AppText>
            <AppText variant="body" weight="semibold">
              {v}
            </AppText>
          </View>
        ))}
      </View>
    </OptionSheet>
  );
}

/* ---------- Contact ---------- */

export type ContactSheetProps = {
  visible: boolean;
  onClose: () => void;
  name: string;
  phone: string;
  email: string;
  /** Subject line for the email. */
  subject?: string;
  /** Show the organiser avatar header instead of a plain title. */
  avatar?: boolean;
  note?: string;
};

/** Call / email options for an organiser or business. */
export function ContactSheet({ visible, onClose, name, phone, email, subject, avatar, note }: ContactSheetProps) {
  const mail = `mailto:${email}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`;
  return (
    <Sheet visible={visible} onClose={onClose} title={avatar ? undefined : `Contact ${name}`} subtitle={avatar ? undefined : 'Usually replies within 2 hours.'} gap={spacing.lg}>
      {avatar ? (
        <View style={styles.contactHead}>
          <Avatar initials={initials(name)} size={size.avatar} />
          <View style={styles.flex}>
            <AppText variant="sectionTitle">{name}</AppText>
            <AppText variant="bodySm" color="inkMuted">
              Usually replies within 2 hours
            </AppText>
          </View>
          <IconButton icon="close" tone="muted" size={size.avatarSm} iconSize={size.iconSm + 2} strokeWidth={2.4} accessibilityLabel="Close" onPress={onClose} style={styles.close} />
        </View>
      ) : null}
      <TileRow boxed icon="phone" title="Call" sub={phone} onPress={() => Linking.openURL(`tel:${phone.replace(/\s/g, '')}`)} />
      <TileRow boxed icon="mail" title="Email" sub={email} onPress={() => Linking.openURL(mail)} />
      {note ? (
        <AppText variant="bodySm" color="inkMuted" lineHeight={19}>
          {note}
        </AppText>
      ) : null}
    </Sheet>
  );
}

/* ---------- Reason form (report, refund, cancel) ---------- */

export type ReasonSheetProps = {
  visible: boolean;
  onClose: () => void;
  title: string;
  intro?: string;
  /** Grey policy box above the reasons. */
  policy?: string;
  question?: string;
  reasons: string[];
  placeholder: string;
  submitLabel: string;
  cancelLabel?: string;
  doneTitle: string;
  doneMessage: string;
  onSubmit?: (reason: string) => void;
};

/** Pick a reason, add details, submit, then a success state. */
export function ReasonSheet({ visible, onClose, title, intro, policy, question, reasons, placeholder, submitLabel, cancelLabel = 'Cancel', doneTitle, doneMessage, onSubmit }: ReasonSheetProps) {
  const [pick, setPick] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const close = () => {
    onClose();
    setPick(null);
    setDone(false);
  };
  const submit = () => {
    if (pick === null) return;
    onSubmit?.(reasons[pick]);
    setDone(true);
  };
  return (
    <Sheet
      visible={visible}
      onClose={close}
      title={done ? undefined : title}
      footer={
        done ? (
          <Button label="Done" size="md" block onPress={close} />
        ) : (
          <View style={styles.buttons}>
            <Button label={cancelLabel} variant="outline" size="md" flex onPress={close} />
            <Button label={submitLabel} size="md" flex disabled={pick === null} onPress={submit} />
          </View>
        )
      }
    >
      {done ? (
        <SuccessNote title={doneTitle} message={doneMessage} />
      ) : (
        <>
          {intro ? (
            <AppText variant="body" color="inkMuted" lineHeight={21}>
              {intro}
            </AppText>
          ) : null}
          {policy ? <PolicyBox text={policy} /> : null}
          {question ? <AppText variant="rowTitle">{question}</AppText> : null}
          <ReasonList options={reasons} value={pick} onChange={setPick} />
          <TextField multiline placeholder={placeholder} accessibilityLabel="More details" />
        </>
      )}
    </Sheet>
  );
}

/** Grey "EVENT POLICY" box. */
export function PolicyBox({ text, label = 'Event policy' }: { text: string; label?: string }) {
  return (
    <View style={styles.policy}>
      <AppText variant="bodySm" weight="semibold" color="inkMuted" uppercase>
        {label}
      </AppText>
      <AppText variant="body" color="inkSoft" lineHeight={21}>
        {text}
      </AppText>
    </View>
  );
}

const REPORT_REASONS = {
  event: ['Scam or fake event', 'Wrong date, time or location', 'Event was cancelled', 'Offensive or inappropriate', 'Something else'],
  business: ['Fake or misleading listing', 'Wrong prices or details', 'Didn’t show up', 'Unsafe or inappropriate', 'Something else'],
};

/** "Report this event / business" form. */
export function ReportSheet({ visible, onClose, subject }: { visible: boolean; onClose: () => void; subject: 'event' | 'business' }) {
  return (
    <ReasonSheet
      visible={visible}
      onClose={onClose}
      title={`Report this ${subject}`}
      intro={`Your report goes to WHA, not the ${subject === 'event' ? 'organiser' : 'business'}.`}
      reasons={REPORT_REASONS[subject]}
      placeholder="Tell us what happened (optional)"
      submitLabel="Send report"
      doneTitle="Thanks for letting us know"
      doneMessage={`We’ll review this ${subject} within 3 business days and email you if we need more details.`}
    />
  );
}

/* ---------- Claimed deal ---------- */

export type DealSheetProps = {
  visible: boolean;
  onClose: () => void;
  deal?: { code: string; title: string; ends: string };
  /** Opened from "View code" rather than a fresh claim. */
  again?: boolean;
  how: string;
  /** Who scans it ("The organiser scans this QR to redeem it."). */
  scan: string;
  /** Primary action next to Done (e.g. "Get tickets with this deal"). Omit for Done only. */
  cta?: { label: string; onPress: () => void };
  extra?: ReactNode;
};

/** Deal claimed / your deal: QR, code and next step. */
export function DealSheet({ visible, onClose, deal, again, how, scan, cta, extra }: DealSheetProps) {
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={again ? 'Your deal' : 'Deal claimed'}
      gap={spacing.lg}
      footer={
        <View style={styles.buttons}>
          {cta ? <Button label="Done" variant="outline" size="md" flex onPress={onClose} /> : null}
          <Button label={cta?.label ?? 'Done'} size="md" flex onPress={cta?.onPress ?? onClose} />
        </View>
      }
    >
      <AppText variant="body" color="inkMuted" lineHeight={21}>
        {how}
      </AppText>
      {deal ? <DealCode code={deal.code} caption={`${deal.title} · ${deal.ends}`} note={`${scan} One use per person. Saved in Profile › My deals.`} /> : null}
      {extra}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0, gap: spacing.xxs },
  contactHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  close: { alignSelf: 'flex-start', marginTop: -spacing.sm, marginRight: -spacing.md },
  buttons: { flexDirection: 'row', gap: spacing.ml },
  boxed: { gap: spacing.lg },
  invoice: { backgroundColor: colors.surfaceSoft, borderRadius: radius.x3, paddingVertical: spacing.xl, paddingHorizontal: spacing.x2, gap: spacing.sm },
  kv: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.ml },
  policy: { backgroundColor: colors.surfaceSoft, borderRadius: radius.x3, paddingVertical: spacing.xl, paddingHorizontal: spacing.x2, gap: spacing.xs },
});
