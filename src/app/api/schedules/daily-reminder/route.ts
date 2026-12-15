import { handleSchedule } from "@vercel/schedules";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  isPushConfigured,
  sendPushToSubscriptions,
  type StoredPushSubscription,
} from "@/lib/push";

function getLocalDateAndHour(
  date: Date,
  timeZone: string
): { localDate: string; localHour: number } {
  const tz = timeZone || "Asia/Tokyo";
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      hour12: false,
    }).formatToParts(date);

    const get = (type: string) =>
      parts.find((p) => p.type === type)?.value ?? "";
    const year = get("year");
    const month = get("month");
    const day = get("day");
    const rawHour = Number(get("hour"));
    const localHour = rawHour === 24 ? 0 : rawHour;

    return {
      localDate: `${year}-${month}-${day}`,
      localHour,
    };
  } catch {
    // Fallback to Asia/Tokyo if an invalid IANA timezone was stored
    return getLocalDateAndHour(date, "Asia/Tokyo");
  }
}

export const POST = handleSchedule(async (metadata) => {
  if (!isPushConfigured()) {
    console.info("[daily-reminder] Skipped: VAPID keys are not configured.");
    return;
  }

  const admin = createAdminClient();
  if (!admin) {
    console.info(
      "[daily-reminder] Skipped: SUPABASE_SERVICE_ROLE_KEY is not configured."
    );
    return;
  }

  // Skip stale backlog deliveries if scheduledAt is more than 2 hours old
  const now = new Date();
  if (now.getTime() - metadata.scheduledAt.getTime() > 2 * 60 * 60 * 1000) {
    console.info(
      `[daily-reminder] Skipped stale execution ${metadata.executionId}`
    );
    return;
  }

  const { data: prefs, error: prefErr } = await admin
    .from("notification_preferences")
    .select("user_id, reminder_hour, timezone, last_reminder_date")
    .eq("daily_reminder_enabled", true);

  if (prefErr || !prefs || prefs.length === 0) {
    if (prefErr) {
      console.error("[daily-reminder] Failed to fetch preferences:", prefErr);
    }
    return;
  }

  // Filter users whose local hour matches reminder_hour and who haven't been reminded today
  const dueUsers: Array<{ userId: string; localDate: string }> = [];
  for (const pref of prefs) {
    const { localDate, localHour } = getLocalDateAndHour(now, pref.timezone);
    if (
      localHour === Number(pref.reminder_hour) &&
      pref.last_reminder_date !== localDate
    ) {
      dueUsers.push({ userId: pref.user_id, localDate });
    }
  }

  if (dueUsers.length === 0) {
    return;
  }

  const dueUserIds = dueUsers.map((u) => u.userId);
  const localDates = Array.from(new Set(dueUsers.map((u) => u.localDate)));

  // Fetch subscriptions and today's logged songs in parallel
  const [{ data: subs }, { data: loggedToday }] = await Promise.all([
    admin
      .from("push_subscriptions")
      .select("id, user_id, endpoint, p256dh, auth")
      .in("user_id", dueUserIds),
    admin
      .from("song_logs")
      .select("user_id, listened_date")
      .in("user_id", dueUserIds)
      .in("listened_date", localDates),
  ]);

  const loggedSet = new Set(
    (loggedToday ?? []).map(
      (row: { user_id: string; listened_date: string }) =>
        `${row.user_id}:${row.listened_date}`
    )
  );

  const subsByUser = new Map<string, StoredPushSubscription[]>();
  for (const sub of (subs ?? []) as StoredPushSubscription[]) {
    const list = subsByUser.get(sub.user_id) ?? [];
    list.push(sub);
    subsByUser.set(sub.user_id, list);
  }

  let totalSent = 0;

  for (const due of dueUsers) {
    // Skip if user already logged at least one song today
    if (loggedSet.has(`${due.userId}:${due.localDate}`)) {
      continue;
    }

    const userSubs = subsByUser.get(due.userId);
    if (!userSubs || userSubs.length === 0) {
      continue;
    }

    const result = await sendPushToSubscriptions(userSubs, {
      title: "🎧 今日の1曲を記録しよう",
      body: "今日聴いたお気に入りの曲を Sounday に残しませんか？",
      url: "/?open=add",
      tag: `sounday-daily-${due.localDate}`,
    });

    if (result.sent > 0) {
      totalSent += result.sent;
      await admin
        .from("notification_preferences")
        .update({
          last_reminder_date: due.localDate,
          updated_at: now.toISOString(),
        })
        .eq("user_id", due.userId);
    }
  }

  console.info(
    `[daily-reminder] Execution ${metadata.executionId}: sent ${totalSent} push notifications.`
  );
});
