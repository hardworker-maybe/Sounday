"use client";

import { useEffect, useState } from "react";
import {
  Bell,
  BellOff,
  Check,
  Clock,
  Gift,
  Loader2,
  Send,
  Smartphone,
} from "lucide-react";
import { useI18n } from "@/components/i18n/I18nProvider";
import {
  getNotificationSettingsAction,
  removePushSubscriptionAction,
  savePushSubscriptionAction,
  sendTestPushAction,
  updateNotificationPreferencesAction,
  type NotificationPreferences,
} from "@/lib/actions/notifications";

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function isRunningStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    nav.standalone === true
  );
}

function isIosDevice(): boolean {
  if (typeof window === "undefined") return false;
  return /iPhone|iPad|iPod/i.test(window.navigator.userAgent);
}

interface NotificationSettingsPanelProps {
  mode: "local" | "supabase";
}

export function NotificationSettingsPanel({
  mode,
}: NotificationSettingsPanelProps) {
  const { t } = useI18n();
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [testing, setTesting] = useState(false);
  const [pushConfigured, setPushConfigured] = useState(true);
  const [migrationRequired, setMigrationRequired] = useState(false);
  const [isSubscribedOnDevice, setIsSubscribedOnDevice] = useState(false);
  const [subscriptionCount, setSubscriptionCount] = useState(0);
  const [permission, setPermission] = useState<
    NotificationPermission | "unsupported"
  >("default");
  const [needsIosHomeScreen, setNeedsIosHomeScreen] = useState(false);
  const [preferences, setPreferences] = useState<NotificationPreferences>({
    gift_enabled: true,
    daily_reminder_enabled: true,
    reminder_hour: 21,
    timezone: "Asia/Tokyo",
  });
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      if (mode === "local") {
        await Promise.resolve();
        if (!cancelled) setLoading(false);
        return;
      }

      const iosNotStandalone = isIosDevice() && !isRunningStandalone();
      const supported =
        typeof window !== "undefined" &&
        "serviceWorker" in navigator &&
        "PushManager" in window &&
        "Notification" in window;

      let nextPermission: NotificationPermission | "unsupported" = "unsupported";
      let subscribed = false;

      if (supported) {
        nextPermission = Notification.permission;
        try {
          const registration = await navigator.serviceWorker.ready;
          const existing = await registration.pushManager.getSubscription();
          subscribed = Boolean(existing);
        } catch {
          subscribed = false;
        }
      }

      const res = await getNotificationSettingsAction();
      if (cancelled) return;

      setNeedsIosHomeScreen(iosNotStandalone);
      setPermission(nextPermission);
      setIsSubscribedOnDevice(subscribed);
      if (res.data) {
        setPushConfigured(res.data.pushConfigured);
        setSubscriptionCount(res.data.subscriptionCount);
        setPreferences(res.data.preferences);
        setMigrationRequired(Boolean(res.data.migrationRequired));
      }
      setLoading(false);
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [mode]);

  const handleToggleDevicePush = async () => {
    setFeedback(null);
    const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!vapidPublicKey || !pushConfigured) {
      setFeedback({ type: "error", text: t("notifications.notConfigured") });
      return;
    }

    setBusy(true);
    try {
      const registration = await navigator.serviceWorker.ready;

      if (isSubscribedOnDevice) {
        const existing = await registration.pushManager.getSubscription();
        if (existing) {
          const endpoint = existing.endpoint;
          await existing.unsubscribe();
          await removePushSubscriptionAction(endpoint);
        }
        setIsSubscribedOnDevice(false);
        setSubscriptionCount((c) => Math.max(0, c - 1));
        setFeedback({ type: "success", text: t("notifications.disabledToast") });
        return;
      }

      const nextPermission = await Notification.requestPermission();
      setPermission(nextPermission);
      if (nextPermission !== "granted") {
        setFeedback({
          type: "error",
          text: t("notifications.permissionDenied"),
        });
        return;
      }

      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
        });
      }

      const json = subscription.toJSON();
      if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
        throw new Error(t("notifications.subscribeFailed"));
      }

      const tz =
        Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Tokyo";
      const res = await savePushSubscriptionAction({
        endpoint: json.endpoint,
        p256dh: json.keys.p256dh,
        auth: json.keys.auth,
        userAgent: navigator.userAgent,
        timezone: tz,
      });

      if (res.error) {
        throw new Error(res.error);
      }

      setIsSubscribedOnDevice(true);
      setSubscriptionCount((c) => Math.max(1, c));
      setPreferences((prev) => ({ ...prev, timezone: tz }));
      setFeedback({ type: "success", text: t("notifications.enabledToast") });
    } catch (err) {
      setFeedback({
        type: "error",
        text: (err as Error).message || t("notifications.subscribeFailed"),
      });
    } finally {
      setBusy(false);
    }
  };

  const handleUpdatePref = async (patch: Partial<NotificationPreferences>) => {
    setFeedback(null);
    const optimistic = { ...preferences, ...patch };
    setPreferences(optimistic);

    const tz =
      Intl.DateTimeFormat().resolvedOptions().timeZone ||
      optimistic.timezone ||
      "Asia/Tokyo";

    const res = await updateNotificationPreferencesAction({
      ...patch,
      timezone: tz,
    });

    if (res.error) {
      setPreferences(preferences);
      setFeedback({ type: "error", text: res.error });
    } else if (res.data) {
      setPreferences(res.data);
    }
  };

  const handleSendTest = async () => {
    setFeedback(null);
    setTesting(true);
    try {
      const res = await sendTestPushAction();
      if (res.error) {
        setFeedback({ type: "error", text: res.error });
      } else {
        setFeedback({ type: "success", text: t("notifications.testSent") });
      }
    } finally {
      setTesting(false);
    }
  };

  if (mode === "local") {
    return (
      <div className="rounded-2xl border border-white/10 bg-white/[0.05] p-4 text-xs leading-relaxed text-white/75">
        {t("notifications.localModeNote")}
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8 text-white/60">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }

  const canSubscribe =
    permission !== "unsupported" &&
    permission !== "denied" &&
    !needsIosHomeScreen &&
    pushConfigured &&
    !migrationRequired;

  return (
    <div className="space-y-3.5">
      {/* Device Push Status Card */}
      <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <span
              className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                isSubscribedOnDevice
                  ? "bg-emerald-500/20 text-emerald-300"
                  : "bg-white/10 text-white/65"
              }`}
            >
              {isSubscribedOnDevice ? (
                <Bell className="h-4 w-4" />
              ) : (
                <BellOff className="h-4 w-4" />
              )}
            </span>
            <div>
              <p className="text-xs font-bold text-white">
                {t("notifications.devicePushTitle")}
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-white/60">
                {isSubscribedOnDevice
                  ? t("notifications.devicePushOn")
                  : t("notifications.devicePushOff")}
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={isSubscribedOnDevice}
            disabled={busy || (!isSubscribedOnDevice && !canSubscribe)}
            onClick={handleToggleDevicePush}
            className={`relative mt-1 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition disabled:opacity-45 cursor-pointer ${
              isSubscribedOnDevice ? "bg-emerald-500" : "bg-white/20"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                isSubscribedOnDevice ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        {/* Helpful platform/setup hints */}
        {needsIosHomeScreen && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-300/25 bg-amber-500/10 p-2.5 text-[11px] leading-relaxed text-amber-100/90">
            <Smartphone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
            <span>{t("notifications.iosHomeScreenHint")}</span>
          </div>
        )}

        {!needsIosHomeScreen && permission === "unsupported" && (
          <p className="mt-2.5 text-[11px] text-amber-200/85">
            {t("notifications.unsupportedBrowser")}
          </p>
        )}

        {permission === "denied" && (
          <p className="mt-2.5 text-[11px] text-rose-200/90">
            {t("notifications.permissionDenied")}
          </p>
        )}

        {!pushConfigured && (
          <p className="mt-2.5 text-[11px] text-amber-200/85">
            {t("notifications.notConfigured")}
          </p>
        )}

        {migrationRequired && (
          <p className="mt-2.5 text-[11px] text-amber-200/85">
            {t("notifications.migrationRequired")}
          </p>
        )}
      </div>

      {/* Individual Notification Toggles */}
      <div className="space-y-2">
        {/* 1. Song Gift Received */}
        <button
          type="button"
          role="switch"
          aria-checked={preferences.gift_enabled}
          disabled={migrationRequired}
          onClick={() =>
            handleUpdatePref({ gift_enabled: !preferences.gift_enabled })
          }
          className="flex w-full items-center justify-between gap-3 rounded-2xl bg-white/[0.06] px-3.5 py-3 text-left transition hover:bg-white/[0.1] disabled:opacity-50 cursor-pointer"
        >
          <span className="flex items-start gap-2.5">
            <Gift className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
            <span>
              <span className="block text-xs font-semibold text-white/95">
                {t("notifications.giftTitle")}
              </span>
              <span className="mt-0.5 block text-[11px] text-white/55">
                {t("notifications.giftDesc")}
              </span>
            </span>
          </span>
          <span
            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition ${
              preferences.gift_enabled ? "bg-rose-500" : "bg-white/20"
            }`}
          >
            <span
              className={`inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${
                preferences.gift_enabled ? "translate-x-4.5" : "translate-x-1"
              }`}
            />
          </span>
        </button>

        {/* 5. Daily Logging Reminder */}
        <div className="rounded-2xl bg-white/[0.06] px-3.5 py-3">
          <button
            type="button"
            role="switch"
            aria-checked={preferences.daily_reminder_enabled}
            disabled={migrationRequired}
            onClick={() =>
              handleUpdatePref({
                daily_reminder_enabled: !preferences.daily_reminder_enabled,
              })
            }
            className="flex w-full items-center justify-between gap-3 text-left disabled:opacity-50 cursor-pointer"
          >
            <span className="flex items-start gap-2.5">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" />
              <span>
                <span className="block text-xs font-semibold text-white/95">
                  {t("notifications.dailyTitle")}
                </span>
                <span className="mt-0.5 block text-[11px] text-white/55">
                  {t("notifications.dailyDesc")}
                </span>
              </span>
            </span>
            <span
              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition ${
                preferences.daily_reminder_enabled
                  ? "bg-sky-500"
                  : "bg-white/20"
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${
                  preferences.daily_reminder_enabled
                    ? "translate-x-4.5"
                    : "translate-x-1"
                }`}
              />
            </span>
          </button>

          {preferences.daily_reminder_enabled && (
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-2.5">
              <label
                htmlFor="sounday-reminder-hour"
                className="text-[11px] font-medium text-white/70"
              >
                {t("notifications.reminderTimeLabel")}
              </label>
              <select
                id="sounday-reminder-hour"
                value={preferences.reminder_hour}
                disabled={migrationRequired}
                onChange={(e) =>
                  handleUpdatePref({ reminder_hour: Number(e.target.value) })
                }
                className="rounded-xl border border-white/15 bg-black/40 px-2.5 py-1 text-xs font-semibold text-white outline-none focus:border-sky-400"
              >
                {Array.from({ length: 24 }, (_, h) => (
                  <option key={h} value={h} className="bg-zinc-900 text-white">
                    {String(h).padStart(2, "0")}:00
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Test Push Button */}
      {(isSubscribedOnDevice || subscriptionCount > 0) && pushConfigured && (
        <button
          type="button"
          disabled={testing || busy}
          onClick={handleSendTest}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.06] px-3.5 py-2.5 text-xs font-semibold text-white/90 transition hover:bg-white/[0.12] disabled:opacity-50 cursor-pointer"
        >
          {testing ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Send className="h-3.5 w-3.5 text-sky-300" />
          )}
          {t("notifications.sendTestButton")}
        </button>
      )}

      {feedback && (
        <div
          className={`flex items-center gap-2 rounded-xl px-3 py-2 text-[11px] ${
            feedback.type === "success"
              ? "border border-emerald-400/30 bg-emerald-500/15 text-emerald-100"
              : "border border-rose-400/30 bg-rose-500/15 text-rose-100"
          }`}
        >
          {feedback.type === "success" && (
            <Check className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}
    </div>
  );
}
