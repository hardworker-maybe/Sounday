"use server";

import { createClient } from "@/lib/supabase/server";
import { getServerI18n } from "@/lib/i18n/server";
import {
  isPushConfigured,
  sendPushToSubscriptions,
  type StoredPushSubscription,
} from "@/lib/push";

export interface NotificationPreferences {
  gift_enabled: boolean;
  daily_reminder_enabled: boolean;
  reminder_hour: number;
  timezone: string;
}

const DEFAULT_PREFERENCES: NotificationPreferences = {
  gift_enabled: true,
  daily_reminder_enabled: true,
  reminder_hour: 21,
  timezone: "Asia/Tokyo",
};

function isMissingTableError(message?: string, code?: string): boolean {
  if (!message && !code) return false;
  if (code === "42P01" || code === "PGRST205") return true;
  const lower = (message ?? "").toLowerCase();
  return (
    lower.includes("does not exist") ||
    lower.includes("could not find the table") ||
    lower.includes("relation")
  );
}

export async function getNotificationSettingsAction(): Promise<{
  data?: {
    pushConfigured: boolean;
    subscriptionCount: number;
    preferences: NotificationPreferences;
    migrationRequired?: boolean;
  };
  error?: string;
}> {
  const supabase = await createClient();
  if (!supabase) {
    return { error: "Supabase is not configured" };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const { t } = await getServerI18n();
    return { error: t("errors.loginRequired") };
  }

  const [{ count, error: subErr }, { data: pref, error: prefErr }] =
    await Promise.all([
      supabase
        .from("push_subscriptions")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id),
      supabase
        .from("notification_preferences")
        .select("gift_enabled, daily_reminder_enabled, reminder_hour, timezone")
        .eq("user_id", user.id)
        .maybeSingle(),
    ]);

  if (
    isMissingTableError(subErr?.message, subErr?.code) ||
    isMissingTableError(prefErr?.message, prefErr?.code)
  ) {
    return {
      data: {
        pushConfigured: isPushConfigured(),
        subscriptionCount: 0,
        preferences: DEFAULT_PREFERENCES,
        migrationRequired: true,
      },
    };
  }

  if (subErr) return { error: subErr.message };
  if (prefErr) return { error: prefErr.message };

  return {
    data: {
      pushConfigured: isPushConfigured(),
      subscriptionCount: count ?? 0,
      preferences: pref
        ? {
            gift_enabled: Boolean(pref.gift_enabled),
            daily_reminder_enabled: Boolean(pref.daily_reminder_enabled),
            reminder_hour: Number(pref.reminder_hour ?? 21),
            timezone: pref.timezone || "Asia/Tokyo",
          }
        : DEFAULT_PREFERENCES,
    },
  };
}

export async function savePushSubscriptionAction(input: {
  endpoint: string;
  p256dh: string;
  auth: string;
  userAgent?: string;
  timezone?: string;
}): Promise<{ success?: boolean; error?: string }> {
  const supabase = await createClient();
  if (!supabase) {
    return { error: "Supabase is not configured" };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const { t } = await getServerI18n();
    return { error: t("errors.loginRequired") };
  }

  const nowIso = new Date().toISOString();
  const { error: subErr } = await supabase.from("push_subscriptions").upsert(
    {
      user_id: user.id,
      endpoint: input.endpoint,
      p256dh: input.p256dh,
      auth: input.auth,
      user_agent: input.userAgent?.slice(0, 300) || null,
      updated_at: nowIso,
    },
    { onConflict: "endpoint" }
  );

  if (subErr) {
    return { error: subErr.message };
  }

  // Ensure preferences row exists with user's detected timezone
  const tz = input.timezone || "Asia/Tokyo";
  const { data: existingPref } = await supabase
    .from("notification_preferences")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!existingPref) {
    await supabase.from("notification_preferences").insert({
      user_id: user.id,
      gift_enabled: true,
      daily_reminder_enabled: true,
      reminder_hour: 21,
      timezone: tz,
      updated_at: nowIso,
    });
  }

  return { success: true };
}

export async function removePushSubscriptionAction(
  endpoint: string
): Promise<{ success?: boolean; error?: string }> {
  const supabase = await createClient();
  if (!supabase) {
    return { error: "Supabase is not configured" };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const { t } = await getServerI18n();
    return { error: t("errors.loginRequired") };
  }

  const { error } = await supabase
    .from("push_subscriptions")
    .delete()
    .eq("user_id", user.id)
    .eq("endpoint", endpoint);

  if (error) return { error: error.message };
  return { success: true };
}

export async function updateNotificationPreferencesAction(
  input: Partial<NotificationPreferences>
): Promise<{ data?: NotificationPreferences; error?: string }> {
  const supabase = await createClient();
  if (!supabase) {
    return { error: "Supabase is not configured" };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const { t } = await getServerI18n();
    return { error: t("errors.loginRequired") };
  }

  const { data: existing } = await supabase
    .from("notification_preferences")
    .select("gift_enabled, daily_reminder_enabled, reminder_hour, timezone")
    .eq("user_id", user.id)
    .maybeSingle();

  const hour =
    typeof input.reminder_hour === "number"
      ? Math.max(0, Math.min(23, Math.floor(input.reminder_hour)))
      : Number(existing?.reminder_hour ?? 21);

  const next: NotificationPreferences = {
    gift_enabled:
      typeof input.gift_enabled === "boolean"
        ? input.gift_enabled
        : Boolean(existing?.gift_enabled ?? true),
    daily_reminder_enabled:
      typeof input.daily_reminder_enabled === "boolean"
        ? input.daily_reminder_enabled
        : Boolean(existing?.daily_reminder_enabled ?? true),
    reminder_hour: hour,
    timezone: input.timezone || existing?.timezone || "Asia/Tokyo",
  };

  const { error } = await supabase.from("notification_preferences").upsert(
    {
      user_id: user.id,
      ...next,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  );

  if (error) return { error: error.message };
  return { data: next };
}

export async function sendTestPushAction(): Promise<{
  sent?: number;
  error?: string;
}> {
  if (!isPushConfigured()) {
    return { error: "VAPID keys are not configured on the server." };
  }

  const supabase = await createClient();
  if (!supabase) {
    return { error: "Supabase is not configured" };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const { t } = await getServerI18n();
    return { error: t("errors.loginRequired") };
  }

  const { data: subs, error } = await supabase
    .from("push_subscriptions")
    .select("id, user_id, endpoint, p256dh, auth")
    .eq("user_id", user.id);

  if (error) return { error: error.message };
  if (!subs || subs.length === 0) {
    return { error: "No active push subscriptions found for this account." };
  }

  const result = await sendPushToSubscriptions(
    subs as StoredPushSubscription[],
    {
      title: "🎧 Sounday テスト通知",
      body: "プッシュ通知の設定が完了しました！曲ギフトや毎日のリマインダーをお届けします。",
      url: "/",
      tag: "sounday-test",
    }
  );

  if (result.sent === 0) {
    return { error: "Push delivery failed. Please re-enable notifications." };
  }

  return { sent: result.sent };
}
