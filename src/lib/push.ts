import * as webpush from "web-push";
import { createAdminClient } from "@/lib/supabase/admin";

export interface PushNotificationPayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
  icon?: string;
}

export interface StoredPushSubscription {
  id: string;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

export function isPushConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY &&
      process.env.VAPID_PRIVATE_KEY
  );
}

let vapidInitialized = false;

function ensureVapidConfigured(): boolean {
  if (!isPushConfigured()) return false;
  if (!vapidInitialized) {
    const subject = process.env.VAPID_SUBJECT || "mailto:noreply@sounday.app";
    webpush.setVapidDetails(
      subject,
      process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
      process.env.VAPID_PRIVATE_KEY!
    );
    vapidInitialized = true;
  }
  return true;
}

export async function sendPushToSubscriptions(
  subscriptions: StoredPushSubscription[],
  payload: PushNotificationPayload
): Promise<{ sent: number; failed: number; expiredIds: string[] }> {
  if (!ensureVapidConfigured() || subscriptions.length === 0) {
    return { sent: 0, failed: 0, expiredIds: [] };
  }

  const body = JSON.stringify({
    title: payload.title,
    body: payload.body,
    url: payload.url || "/",
    tag: payload.tag || "sounday-notification",
    icon: payload.icon || "/icons/icon-192x192.png",
  });

  let sent = 0;
  let failed = 0;
  const expiredIds: string[] = [];

  await Promise.all(
    subscriptions.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: {
              p256dh: sub.p256dh,
              auth: sub.auth,
            },
          },
          body,
          { TTL: 60 * 60 * 12 }
        );
        sent += 1;
      } catch (err) {
        failed += 1;
        const statusCode = (err as { statusCode?: number })?.statusCode;
        if (statusCode === 404 || statusCode === 410) {
          expiredIds.push(sub.id);
        } else {
          console.warn("Web push delivery failed:", statusCode ?? err);
        }
      }
    })
  );

  if (expiredIds.length > 0) {
    const admin = createAdminClient();
    if (admin) {
      await admin.from("push_subscriptions").delete().in("id", expiredIds);
    }
  }

  return { sent, failed, expiredIds };
}

export async function sendPushToUser(
  userId: string,
  payload: PushNotificationPayload
): Promise<{ sent: number; failed: number }> {
  if (!ensureVapidConfigured()) {
    return { sent: 0, failed: 0 };
  }

  const admin = createAdminClient();
  if (!admin) {
    return { sent: 0, failed: 0 };
  }

  const { data: subs, error } = await admin
    .from("push_subscriptions")
    .select("id, user_id, endpoint, p256dh, auth")
    .eq("user_id", userId);

  if (error || !subs || subs.length === 0) {
    return { sent: 0, failed: 0 };
  }

  const result = await sendPushToSubscriptions(
    subs as StoredPushSubscription[],
    payload
  );
  return { sent: result.sent, failed: result.failed };
}

export async function sendGiftPushNotification(params: {
  recipientId: string;
  senderName: string;
  songTitle: string;
  artist?: string | null;
}): Promise<void> {
  if (!ensureVapidConfigured()) return;

  const admin = createAdminClient();
  if (!admin) return;

  const { data: pref } = await admin
    .from("notification_preferences")
    .select("gift_enabled")
    .eq("user_id", params.recipientId)
    .maybeSingle();

  // Default to enabled when user has subscribed but has no preference row yet
  if (pref && pref.gift_enabled === false) {
    return;
  }

  const songLine = params.artist
    ? `『${params.songTitle}』 - ${params.artist}`
    : `『${params.songTitle}』`;

  await sendPushToUser(params.recipientId, {
    title: `🎁 ${params.senderName}さんから曲ギフト`,
    body: `${songLine} が届きました`,
    url: "/?open=gifts",
    tag: `sounday-gift-${Date.now()}`,
  });
}
