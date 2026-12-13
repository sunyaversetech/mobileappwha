import { useEffect } from 'react';
import { router, type Href } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { notificationKeys } from '@/api/hooks/useNotifications';
import { notificationsApi } from '@/api/services/notifications';
import { useAuth } from '@/store/AuthStore';
import { onPushOpened, registerPush } from './push';

/** Registers for push once signed in, and opens a tapped notification's link (marking it read). */
export function usePush() {
  const { status } = useAuth();
  const qc = useQueryClient();

  useEffect(() => {
    if (status === 'signedIn') void registerPush();
  }, [status]);

  useEffect(
    () =>
      onPushOpened((d) => {
        if (d.notification_id) {
          notificationsApi.read({ ids: [d.notification_id] }).then(
            () => qc.invalidateQueries({ queryKey: notificationKeys.all }),
            () => undefined,
          );
        }
        if (d.href) router.push(d.href as Href);
        // Team invites are pushed without a link; open the invite itself.
        else if (d.type === 'business_invite' && d.related_id) router.push({ pathname: '/invite', params: { id: d.related_id } });
      }),
    [qc],
  );
}
