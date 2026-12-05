import { pl } from "@/content/pl";

/** Placeholder for routes that exist in the skeleton but are not implemented yet. */
export function PagePlaceholder({
  title,
  todo,
}: {
  title: string;
  todo: string;
}) {
  return (
    <section className="mx-auto w-full max-w-2xl space-y-3 p-6">
      <h1 className="text-3xl font-semibold">{title}</h1>
      <p className="text-muted-foreground">{pl.common.todo}</p>
      {process.env.NODE_ENV !== "production" && (
        <p className="rounded-md border border-dashed p-3 font-mono text-sm">
          TODO: {todo}
        </p>
      )}
    </section>
  );
}
