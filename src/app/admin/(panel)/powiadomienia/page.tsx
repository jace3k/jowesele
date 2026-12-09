import { BellOff, CalendarClock, FlaskConical, MailCheck } from "lucide-react";
import Link from "next/link";
import { cn } from "cn";
import { AdminPage } from "@/components/admin/admin-page";
import { BroadcastComposer } from "@/components/admin/notifications/broadcast-composer";
import { NotificationLog } from "@/components/admin/notifications/notification-log";
import { pl } from "@/content/pl";
import { db } from "@/db";
import {
  getNotificationStats,
  listNotificationLog,
} from "@/lib/admin/notifications";
import { requireAdmin } from "@/lib/auth/session";
import { formatDateTime } from "@/lib/dates";
import { env } from "@/lib/env";
import { LOG_FILTERS, type LogFilter } from "@/lib/validation/notifications";

const t = pl.admin.notifications;

export const metadata = { title: pl.admin.nav.notifications };

export default async function Page({
  searchParams,
}: PageProps<"/admin/powiadomienia">) {
  await requireAdmin();
  const sp = await searchParams;
  const filter: LogFilter = LOG_FILTERS.includes(sp.status as LogFilter)
    ? (sp.status as LogFilter)
    : "all";
  const page = Math.max(1, Math.floor(Number(sp.page)) || 1);

  const [stats, log, settings] = await Promise.all([
    getNotificationStats(),
    listNotificationLog(filter, page),
    db.query.settings.findFirst({
      columns: {
        rsvpDeadline: true,
        rsvpReminderDays: true,
        siteReady: true,
        notificationsEnabled: true,
      },
    }),
  ]);

  const enabled = settings?.notificationsEnabled ?? false;
  const testChannels = [
    env.EMAIL_DRIVER === "console" && t.compose.channelLabels.email,
    env.SMS_DRIVER === "console" && t.compose.channelLabels.sms,
  ].filter(Boolean);

  const days = settings?.rsvpReminderDays ?? [];
  const reminders = !settings?.rsvpDeadline
    ? t.auto.noDeadline
    : days.length === 0
      ? t.auto.remindersOff
      : t.auto.reminders(
          days.join(", "),
          formatDateTime(settings.rsvpDeadline),
        );

  const figures = [
    { label: t.stats.emailConsent, value: stats.emailConsent },
    { label: t.stats.smsConsent, value: stats.smsConsent },
    {
      label: t.stats.unanswered,
      value: `${stats.unansweredReachable} / ${stats.unanswered}`,
    },
    { label: t.stats.sent, value: stats.sent },
    { label: t.stats.failed, value: stats.failed, warn: stats.failed > 0 },
  ];

  return (
    <AdminPage title={pl.admin.nav.notifications} description={t.description}>
      {!enabled && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-warning-border bg-warning-soft px-4 py-3 text-sm"
        >
          <BellOff
            aria-hidden
            className="mt-0.5 size-5 shrink-0 text-warning"
          />
          <div>
            {t.disabled}
            <Link
              href="/admin/ustawienia"
              className="flex min-h-11 w-fit items-center font-medium underline underline-offset-4 md:min-h-8"
            >
              {t.auto.change}
            </Link>
          </div>
        </div>
      )}
      {enabled && testChannels.length > 0 && (
        <p
          role="status"
          className="flex items-start gap-3 rounded-xl border border-warning-border bg-warning-soft px-4 py-3 text-sm"
        >
          <FlaskConical
            aria-hidden
            className="mt-0.5 size-5 shrink-0 text-warning"
          />
          {t.testMode(testChannels.join(", "))}
        </p>
      )}

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {figures.map((f) => (
          <div
            key={f.label}
            className="rounded-xl border bg-card px-4 py-3 shadow-xs"
          >
            <dt className="text-sm text-muted-foreground">{f.label}</dt>
            <dd
              className={cn(
                "text-2xl font-semibold tabular-nums",
                f.warn && "text-destructive",
              )}
            >
              {f.value}
            </dd>
          </div>
        ))}
      </dl>

      {enabled && (
        <section className="grid gap-3 rounded-xl border bg-card p-4 md:p-6">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold">{t.auto.title}</h2>
            <p className="text-sm text-muted-foreground">{t.auto.hint}</p>
          </div>
          <ul className="grid gap-2 text-sm">
            <li className="flex items-start gap-2">
              <MailCheck
                aria-hidden
                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
              />
              {t.auto.confirmation}
            </li>
            <li className="flex items-start gap-2">
              <CalendarClock
                aria-hidden
                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
              />
              <span>
                {reminders}
                {settings && !settings.siteReady && days.length > 0 && (
                  <span className="block text-warning">
                    {t.auto.siteNotReady}
                  </span>
                )}
              </span>
            </li>
          </ul>
          <Link
            href="/admin/ustawienia"
            className="inline-flex min-h-11 w-fit items-center text-sm font-medium underline underline-offset-4 md:min-h-8"
          >
            {t.auto.change}
          </Link>
        </section>
      )}

      {enabled && <BroadcastComposer />}

      <NotificationLog
        rows={log.rows}
        filter={filter}
        page={Math.min(page, log.pages)}
        pages={log.pages}
      />
    </AdminPage>
  );
}
