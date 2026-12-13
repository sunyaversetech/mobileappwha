/** Web build: no push notifications. */

export type PushData = { href?: string | null; notification_id?: string | null; type?: string | null; related_id?: string | null };

export async function registerPush(): Promise<void> {}

export async function unregisterPush(): Promise<void> {}

export function onPushOpened(_handle: (data: PushData) => void): () => void {
  return () => undefined;
}
