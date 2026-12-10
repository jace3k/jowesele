import { FileDown } from "lucide-react";
import { adminButton } from "@/components/admin/controls";
import { Button } from "@/components/ui/button";
import { pl } from "@/content/pl";

const t = pl.admin.invitations.pdf;

/** Printable-PDF URL for one invitation. */
export const invitationPdfSrc = (id: string) => `/admin/zaproszenia/${id}/pdf`;

/**
 * Bulk printable PDF of the invitations the list currently shows (same
 * filters and order, passed as `search`), one A6 page each.
 */
export function InvitationsPdfLink({
  search,
  count,
}: {
  /** The list's current search params, without a leading "?". */
  search: string;
  count: number;
}) {
  const label = (
    <>
      <FileDown aria-hidden />
      {t.all}
    </>
  );
  if (count === 0)
    return (
      <Button variant="outline" className={adminButton} disabled>
        {label}
      </Button>
    );
  return (
    <Button asChild variant="outline" className={adminButton}>
      <a
        href={`/admin/zaproszenia/pdf${search && `?${search}`}`}
        title={t.hint(count)}
        download
      >
        {label}
      </a>
    </Button>
  );
}
