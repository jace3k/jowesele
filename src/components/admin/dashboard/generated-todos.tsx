import { cn } from "cn";
import {
  Armchair,
  BedDouble,
  BookHeart,
  ChevronRight,
  Globe,
  ImageOff,
  Mails,
  MessageSquareText,
  Music,
  UserPen,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { pl } from "@/content/pl";
import type { GeneratedTodo, GeneratedTodoKey } from "@/lib/admin/dashboard";
import { formatDate } from "@/lib/dates";

const t = pl.admin.dashboard.todo;

const ICONS: Record<GeneratedTodoKey, LucideIcon> = {
  awaiting: Mails,
  missingNames: UserPen,
  guestbook: BookHeart,
  songs: Music,
  notes: MessageSquareText,
  photos: ImageOff,
  hotel: BedDouble,
  siteReady: Globe,
  seating: Armchair,
};

function label(todo: GeneratedTodo): string {
  const items = t.items;
  switch (todo.key) {
    case "siteReady":
      return items.siteReady;
    case "seating":
      return items.seating;
    default:
      return items[todo.key](todo.count);
  }
}

/** To-do rows the app derives from data; each links to where it's handled. */
export function GeneratedTodos({
  todos,
  deadline,
}: {
  todos: GeneratedTodo[];
  deadline: Date | null;
}) {
  if (todos.length === 0) return null;
  return (
    <ul className="divide-y">
      {todos.map((todo) => {
        const Icon = ICONS[todo.key];
        return (
          <li key={todo.key}>
            <Link
              href={todo.href}
              className={cn(
                "flex min-h-12 items-center gap-3 px-4 py-2.5 transition-colors hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:outline-none md:px-5",
                todo.urgent && "text-destructive",
              )}
            >
              <Icon
                aria-hidden
                className={cn(
                  "size-5 shrink-0",
                  todo.urgent ? "text-destructive" : "text-primary",
                )}
              />
              <span className="min-w-0 flex-1">
                <span className="font-medium">{label(todo)}</span>
                {todo.key === "awaiting" && deadline && (
                  <span
                    className={cn(
                      "ml-1 text-sm",
                      todo.urgent
                        ? "text-destructive"
                        : "text-muted-foreground",
                    )}
                  >
                    · {t.deadlineSuffix(formatDate(deadline))}
                  </span>
                )}
              </span>
              <ChevronRight
                aria-hidden
                className="size-4 shrink-0 text-muted-foreground"
              />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
