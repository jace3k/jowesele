import Link from "next/link";
import { pl } from "@/content/pl";
import type { DashboardData, NoteRow } from "@/lib/admin/dashboard";
import { formatDate } from "@/lib/dates";
import { DashboardEmpty, DashboardSection } from "./dashboard-section";
import { NoteHandledButton } from "./note-handled-button";

const t = pl.admin.dashboard.notes;

function Note({ note }: { note: NoteRow }) {
  return (
    <li className="space-y-2 px-4 py-3 md:px-5">
      <p className="text-sm text-muted-foreground">
        <Link
          href={`/admin/zaproszenia/${note.invitationId}`}
          className="inline-flex min-h-11 items-center font-medium text-foreground underline-offset-4 hover:underline"
        >
          {note.displayName}
        </Link>
        {note.writtenAt && ` · ${formatDate(note.writtenAt)}`}
      </p>
      <p className="break-words whitespace-pre-wrap">{note.text}</p>
      <NoteHandledButton
        invitationId={note.invitationId}
        displayName={note.displayName}
        handled={note.handledAt !== null}
        seenUpdatedAt={note.writtenAt?.toISOString() ?? null}
      />
    </li>
  );
}

/** Household notes from the invitation card, open ones first. */
export function NotesList({ notes }: { notes: DashboardData["notes"] }) {
  return (
    <DashboardSection id="notes" title={`${t.title} (${notes.open.length})`}>
      {notes.open.length === 0 ? (
        <DashboardEmpty>{t.empty}</DashboardEmpty>
      ) : (
        <ul className="divide-y">
          {notes.open.map((n) => (
            <Note key={n.invitationId} note={n} />
          ))}
        </ul>
      )}
      {notes.handled.length > 0 && (
        <details className="border-t">
          <summary className="flex min-h-11 cursor-pointer items-center px-4 text-sm font-medium text-muted-foreground md:px-5">
            {t.handled(notes.handled.length)}
          </summary>
          <ul className="divide-y border-t">
            {notes.handled.map((n) => (
              <Note key={n.invitationId} note={n} />
            ))}
          </ul>
        </details>
      )}
    </DashboardSection>
  );
}
