import { AdminPage } from "@/components/admin/admin-page";
import { AwaitingList } from "@/components/admin/dashboard/awaiting-list";
import { CateringSummary } from "@/components/admin/dashboard/catering-summary";
import { DashboardSection } from "@/components/admin/dashboard/dashboard-section";
import { GeneratedTodos } from "@/components/admin/dashboard/generated-todos";
import { HotelList } from "@/components/admin/dashboard/hotel-list";
import { MissingNamesList } from "@/components/admin/dashboard/missing-names-list";
import { NotesList } from "@/components/admin/dashboard/notes-list";
import { TaskList } from "@/components/admin/dashboard/task-list";
import { pl } from "@/content/pl";
import { requireAdmin } from "@/lib/auth/session";
import { getDashboard, type DashboardData } from "@/lib/admin/dashboard";

export const metadata = { title: pl.admin.nav.dashboard };

const t = pl.admin.dashboard;

function deadlineText({ at, daysLeft }: DashboardData["deadline"]) {
  if (!at || daysLeft === null) return null;
  if (daysLeft < 0) return t.deadline.past;
  if (daysLeft === 0) return t.deadline.today;
  return t.deadline.daysLeft(daysLeft);
}

export default async function Page() {
  await requireAdmin();
  const data = await getDashboard();
  const deadline = deadlineText(data.deadline);
  const nothingToDo = data.todos.length === 0 && data.tasks.open.length === 0;

  return (
    <AdminPage
      title={pl.admin.nav.dashboard}
      description={
        <>
          {t.rsvpProgress(data.totals.responded, data.totals.invitations)}
          {deadline && (
            <span
              className={
                data.deadline.daysLeft !== null && data.deadline.daysLeft <= 7
                  ? "font-medium text-destructive"
                  : undefined
              }
            >
              {" · "}
              {deadline}
            </span>
          )}
        </>
      }
    >
      <DashboardSection id="todo" title={t.todo.title}>
        <GeneratedTodos todos={data.todos} deadline={data.deadline.at} />
        {nothingToDo && (
          <p className="px-4 py-6 text-muted-foreground md:px-5">
            {t.todo.allDone}
          </p>
        )}
        <TaskList
          open={data.tasks.open}
          done={data.tasks.done}
          admins={data.admins}
        />
      </DashboardSection>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <AwaitingList awaiting={data.awaiting} />
        <NotesList notes={data.notes} />
      </div>

      <MissingNamesList missingNames={data.missingNames} />
      <HotelList hotel={data.hotel} />
      <CateringSummary catering={data.catering} />
    </AdminPage>
  );
}
