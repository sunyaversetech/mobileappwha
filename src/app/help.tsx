import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, GroupLabel, Header, Icon, MenuRow, Screen, ScrollBody, Sheet, Tap, TextField } from '@/components/ui';
import { colors, radius, size, spacing, type IconName } from '@/theme';

type Article = { title: string; body: string[] };

const ARTICLES: Article[] = [
  {
    title: 'Where are my tickets?',
    body: [
      'Your tickets are in the Activity tab. Open Upcoming, tap the event, and each ticket shows its own QR code to scan at the door. Turn your screen brightness up when you get there.',
      'We also email your tickets and receipt as soon as you pay, so check your inbox and your spam folder for a message from What’s Happening.',
      'Activity shows the tickets for the account you’re logged in to. If it looks empty, check you’re logged in with the email you used to buy. Tickets bought on a partner’s site are delivered by that partner, not in the app.',
    ],
  },
  {
    title: 'How do I cancel or reschedule?',
    body: [
      'Bookings: open the booking from the Activity tab. Tap Reschedule to pick a new time; your payment moves with it at no extra charge. To cancel, go to the booking’s Help tab and tap Cancel booking.',
      'Each business sets its own cancellation policy, shown on the Help tab. Cancelling inside the free window costs nothing. After that, the business may keep part of the booking as a late fee, and we show you the amount before you confirm. Some bookings can’t be moved or cancelled, in which case the buttons are off.',
      'Event tickets: tickets can’t be moved to another date. If you can’t go, open the ticket, go to its Help tab and tap Request a refund, or Cancel registration for a free event.',
    ],
  },
  {
    title: 'Getting a refund',
    body: [
      'Bookings: when you cancel a booking you paid for in the app, the refund starts automatically. Anything kept as a late fee under the business’s policy is taken off first. If the business cancels, you get a full refund.',
      'Event tickets: refunds are decided by the organiser under the refund policy shown on the event and on your ticket. Open the ticket, go to its Help tab and tap Request a refund. This opens an email to the organiser with your order number. Your tickets stop working once they’re refunded.',
      'If an event is cancelled, everyone with a ticket is refunded in full without having to ask.',
      'Refunds go back to the card you paid with and usually arrive in 3–5 business days. If yours hasn’t arrived after that, email support with your order or booking number.',
    ],
  },
  {
    title: 'Booked as a guest',
    body: [
      'You can buy event tickets without an account. We email your tickets and receipt to the address you entered at checkout, so that email is your ticket. Show its QR code at the door.',
      'Guest orders don’t show up in the Activity tab, because Activity only lists what belongs to a logged-in account.',
      'Can’t find the email? Check your spam folder, then email support with the name, email and phone number you used at checkout and we’ll send it again. For a refund, contact the organiser from the event page or email support with your order number.',
      'Booking a service or registering for a free event needs an account, so those always appear in Activity once you’re logged in.',
    ],
  },
];

const ACCOUNT: Article[] = [
  {
    title: 'Adding or changing a card',
    body: [
      'Go to Profile, then Settings, then Payment methods. Tap Add a card and enter it in the secure payment form. Saved cards show up at checkout for tickets and bookings.',
      'Tap Edit next to a card to make it your default, which is the one used first when you pay, or to remove it. To change a card’s details, remove it and add it again.',
      'Cards are stored by our payment provider, Stripe. WHA never sees or stores your full card number. On Android, Google Pay is offered at checkout without saving a card.',
      'You can also pay with a new card at checkout without saving it. Guests need an account to save cards.',
    ],
  },
  {
    title: 'Changing your password',
    body: [
      'Go to Profile, then Settings, then Privacy & security, then Change password. Enter your current password and a new one of at least 8 characters.',
      'Changing it logs your other phones and tablets out of the app. The one you’re using stays logged in, and we email you to say the password changed.',
      'Forgot it? Log out, tap Forgot password on the log in page and we’ll email you a code to set a new one.',
      'If you joined with Google, your account has no password. Privacy & security shows Set a password, which lets you log in with your email as well.',
    ],
  },
  {
    title: 'Two-step verification',
    body: [
      'With two-step verification on, logging in to the app with your password also needs a 6-digit code that we email you. Someone who learns your password still can’t get in without your inbox.',
      'Turn it on in Settings, then Privacy & security, then Two-step verification. Enter your password, then the code we send, which checks you can receive our emails. Turn it off in the same place with your password.',
      'Codes last 10 minutes and you get five tries. If one doesn’t arrive, check spam, then tap Send a new code.',
      'It applies to password log in in the app. Logging in with Google or a passkey doesn’t ask for a code, because those check it’s you in their own way.',
    ],
  },
  {
    title: 'Logging in with a passkey',
    body: [
      'A passkey logs you in with Face ID, your fingerprint or your screen lock instead of a password. There’s nothing to remember, and it can’t be guessed or given away to a fake website.',
      'Add one in Settings, then Privacy & security, then Passkeys, then Add a passkey on this phone. Your phone saves it in its password manager, such as iCloud Keychain or Google Password Manager, which can share it with your other devices.',
      'Next time, tap Log in with a passkey on the log in page. Your password keeps working too.',
      'Remove a passkey from the same Passkeys list if you lose a device. That stops it logging in to WHA straight away.',
    ],
  },
  {
    title: 'Downloading your data',
    body: [
      'Go to Settings, then Privacy & security, then Download my data. We email a file to the address on your account with everything WHA holds about you: your details, bookings, tickets, reviews, saved items, deals and points.',
      'The file is in JSON format, which opens in any text editor. Card details aren’t in it, because they’re held by our payment provider and not by WHA.',
      'You can ask once an hour. It’s sent by email so that only someone who can open your inbox gets it.',
      'To remove your data instead, use Delete account at the bottom of Settings. Our privacy policy, also under Privacy & security, explains what we collect and why.',
    ],
  },
];

const GROUPS = [
  { label: 'POPULAR', articles: ARTICLES },
  { label: 'ACCOUNT & SECURITY', articles: ACCOUNT },
];
const ALL = GROUPS.flatMap((g) => g.articles);

const CONTACT: { icon: IconName; title: string; sub: string }[] = [
  { icon: 'chat', title: 'Chat with us', sub: '9 am – 6 pm, 7 days' },
  { icon: 'mail', title: 'Email support', sub: 'support@whatshappening.com.au' },
];

/** Help & support (HelpSupport). */
export default function HelpSupport() {
  const [query, setQuery] = useState('');
  const [article, setArticle] = useState(ARTICLES[0]);
  const [open, setOpen] = useState(false);

  const q = query.trim().toLowerCase();
  const found = ALL.filter((a) => `${a.title} ${a.body.join(' ')}`.toLowerCase().includes(q));
  const groups = q ? [{ label: 'RESULTS', articles: found }] : GROUPS;
  const show = (a: Article) => {
    setArticle(a);
    setOpen(true);
  };

  return (
    <Screen>
      <Header title="Help & support" large />
      <ScrollBody padTop={spacing.x4} padBottom={spacing.x10} gap={spacing.x3}>
        <TextField shape="pill" icon="search" placeholder="Search help articles" accessibilityLabel="Search help" value={query} onChangeText={setQuery} containerStyle={styles.search} />
        {groups.map((g) => (
          <View key={g.label} style={styles.group}>
            <GroupLabel plain>{g.label}</GroupLabel>
            <View>
              {g.articles.map((a, i) => (
                <MenuRow key={a.title} icon="document" label={a.title} last={i === g.articles.length - 1} onPress={() => show(a)} />
              ))}
              {g.articles.length === 0 ? (
                <AppText variant="body" color="inkMuted">
                  No articles match that. Try another word, or contact us below.
                </AppText>
              ) : null}
            </View>
          </View>
        ))}
        <GroupLabel plain>CONTACT US</GroupLabel>
        <View style={styles.grid}>
          {CONTACT.map((c) => (
            <Tap key={c.title} style={styles.card}>
              <Icon name={c.icon} size={size.iconMd} />
              <AppText variant="body" weight="semibold">
                {c.title}
              </AppText>
              <AppText variant="caption" color="inkMuted">
                {c.sub}
              </AppText>
            </Tap>
          ))}
        </View>
      </ScrollBody>

      <Sheet visible={open} onClose={() => setOpen(false)} title={article.title}>
        {article.body.map((p) => (
          <AppText key={p} variant="body" color="inkSoft" lineHeight={21}>
            {p}
          </AppText>
        ))}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: { marginBottom: spacing.xs },
  group: { gap: spacing.x3 },
  grid: { flexDirection: 'row', gap: spacing.ml },
  card: { flex: 1, minWidth: 0, padding: spacing.x2, gap: spacing.md, borderRadius: radius.x4, borderWidth: size.hairline, borderColor: colors.hairline, backgroundColor: colors.surface },
});
