import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useQueryClient } from '@tanstack/react-query';
import { bizKeys } from '@/api/hooks/useBiz';
import { Screen } from '@/components/ui';
import { colors } from '@/theme';

/**
 * Where Stripe sends the owner back after the ID check or payouts setup
 * (`stripe-return?flow=…&business=…&result=…`). The in-app browser usually
 * catches this address first; this screen is for when the link opens the app
 * itself (Android, or the app in a browser). It carries no result: refresh the
 * business and go back to where the owner was.
 */
export default function StripeReturnScreen() {
  const qc = useQueryClient();

  useEffect(() => {
    // In a browser: hand the result to the page that opened Stripe and close this window.
    if (WebBrowser.maybeCompleteAuthSession().type === 'success') return;
    void qc.invalidateQueries({ queryKey: bizKeys.all });
    if (router.canGoBack()) router.back();
    else router.replace('/biz-setup');
  }, [qc]);

  return (
    <Screen style={styles.center}>
      <ActivityIndicator color={colors.link} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
});
