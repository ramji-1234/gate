import * as webpush from "web-push";
import { createAdminClient } from "@/lib/supabase/admin";

// Sends a push notification to every device a resident has turned
// notifications on for. This needs the service role key (to read another
// person's subscriptions - a guard logging an entry isn't that resident),
// so it silently does nothing if that key isn't configured, same as the
// other admin-only features in this app when running locally.
export async function sendPushToResident(
  residentId: string,
  payload: { title: string; body: string; url?: string },
): Promise<void> {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!publicKey || !privateKey || !subject) {
    return;
  }

  let admin;
  try {
    admin = createAdminClient();
  } catch {
    return;
  }

  const { data: subs } = await admin
    .from("push_subscriptions")
    .select("id, endpoint, p256dh, auth_key")
    .eq("profile_id", residentId);

  if (!subs || subs.length === 0) {
    return;
  }

  webpush.setVapidDetails(subject, publicKey, privateKey);

  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth_key },
          },
          JSON.stringify(payload),
        );
      } catch (err: unknown) {
        // A 404/410 means the browser has thrown this subscription away
        // (uninstalled, cleared data, etc.) - stop trying to use it.
        const status = (err as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) {
          await admin.from("push_subscriptions").delete().eq("id", sub.id);
        }
      }
    }),
  );
}
