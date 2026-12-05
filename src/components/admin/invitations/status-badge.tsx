import { CircleCheck, CircleDashed, CircleX, Eye } from "lucide-react";
import { cn } from "cn";
import { pl } from "@/content/pl";
import type { GuestStatus, InvitationStatus } from "@/lib/admin/invitations";

const t = pl.admin.invitations;

const invitationStyles: Record<
  InvitationStatus,
  { className: string; Icon: typeof Eye }
> = {
  notOpened: {
    className: "border-border bg-muted text-muted-foreground",
    Icon: CircleDashed,
  },
  opened: {
    className: "border-warning-border bg-warning-soft text-warning",
    Icon: Eye,
  },
  attending: {
    className: "border-success-border bg-success-soft text-success",
    Icon: CircleCheck,
  },
  declined: {
    className: "border-destructive-border bg-destructive-soft text-destructive",
    Icon: CircleX,
  },
};

const pill =
  "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap [&>svg]:size-3.5 [&>svg]:shrink-0";

/** Status pill with an icon, so the state never relies on colour alone. */
export function InvitationStatusBadge({
  status,
  className,
}: {
  status: InvitationStatus;
  className?: string;
}) {
  const { className: tone, Icon } = invitationStyles[status];
  return (
    <span className={cn(pill, tone, className)}>
      <Icon aria-hidden />
      {t.status[status]}
    </span>
  );
}

const guestStyles: Record<
  GuestStatus,
  { className: string; Icon: typeof Eye }
> = {
  pending: invitationStyles.notOpened,
  attending: invitationStyles.attending,
  declined: invitationStyles.declined,
};

export function GuestStatusBadge({ status }: { status: GuestStatus }) {
  const { className: tone, Icon } = guestStyles[status];
  return (
    <span className={cn(pill, tone)}>
      <Icon aria-hidden />
      {t.guestStatus[status]}
    </span>
  );
}
