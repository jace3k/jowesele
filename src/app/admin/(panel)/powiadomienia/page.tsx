import { AdminPlaceholder } from "@/components/admin/admin-page";
import { pl } from "@/content/pl";

export const metadata = { title: pl.admin.nav.notifications };

export default function Page() {
  return (
    <AdminPlaceholder
      title={pl.admin.nav.notifications}
      todo="Reminders to non-responders/everyone via email/SMS (SMS only sms_opt_in); preview; enqueue notification.send; show notification_log."
    />
  );
}
