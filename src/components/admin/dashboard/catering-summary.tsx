import { FileSpreadsheet } from "lucide-react";
import { pl } from "@/content/pl";
import type { CateringSummary as Summary } from "@/lib/admin/dashboard";
import type { Diet } from "@/lib/admin/invitations";
import { DashboardEmpty, DashboardSection } from "./dashboard-section";

const t = pl.admin.dashboard.catering;
const DIETS: Diet[] = [
  "standard",
  "vegetarian",
  "vegan",
  "gluten_free",
  "other",
];

/** Compact figures for the caterer and the venue. */
export function CateringSummary({ catering }: { catering: Summary }) {
  return (
    <DashboardSection
      title={t.title}
      action={
        catering.events.length > 0 && (
          <a
            href="/admin/zaproszenia/eksport.csv"
            download
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            <FileSpreadsheet aria-hidden className="size-4" />
            {pl.admin.invitations.export}
          </a>
        )
      }
    >
      {catering.events.length === 0 ? (
        <DashboardEmpty>{t.noEvents}</DashboardEmpty>
      ) : (
        <div className="grid gap-5 px-4 py-4 text-sm md:grid-cols-2 md:px-5">
          <ul className="space-y-2">
            {catering.events.map((e) => (
              <li key={e.id}>
                <p className="font-medium">{e.name}</p>
                <p className="text-muted-foreground">
                  {t.attending(e.adults, e.children)} · {t.declined(e.declined)}{" "}
                  · {t.pending(e.pending)}
                </p>
              </li>
            ))}
          </ul>
          <div className="space-y-3">
            <div>
              <p className="font-medium">{t.diets}</p>
              <p className="text-muted-foreground">
                {DIETS.filter((d) => catering.diets[d] > 0)
                  .map((d) => `${pl.invitation.diets[d]}: ${catering.diets[d]}`)
                  .join(" · ") || "—"}
              </p>
            </div>
            <div>
              <p className="font-medium">{t.allergies}</p>
              {catering.allergies.length === 0 ? (
                <p className="text-muted-foreground">{t.noAllergies}</p>
              ) : (
                <ul className="text-muted-foreground">
                  {catering.allergies.map((a, i) => (
                    <li key={i}>
                      {a.name}: {a.text}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <p className="text-muted-foreground">
              {t.highChairs(catering.highChairs)}
            </p>
          </div>
        </div>
      )}
    </DashboardSection>
  );
}
