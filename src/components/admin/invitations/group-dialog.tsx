"use client";

import { Check } from "lucide-react";
import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import { useId, useState, useTransition } from "react";
import { saveInvitationGroup } from "@/app/admin/(panel)/zaproszenia/group-actions";
import { adminButton, adminControl } from "@/components/admin/controls";
import { Field } from "@/components/admin/invitations/invitation-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "cn";
import { pl } from "@/content/pl";
import type { InvitationGroup } from "@/lib/admin/invitations";
import { fieldErrors } from "@/lib/validation/invitation-admin";
import {
  type GroupColor,
  groupColors,
  groupPalette,
  invitationGroupSchema,
} from "@/lib/validation/invitation-group";
import { groupColorStyles, groupTick } from "./group-colors";

const g = pl.admin.invitations.groups;

/**
 * Add (group null) or edit one invitation group. `onSaved` gets the group's
 * id; the caller refreshes. A new group gets the next unused colour.
 */
export function GroupDialog({
  group,
  usedColors = [],
  onClose,
  onSaved,
}: {
  group: InvitationGroup | null;
  usedColors?: GroupColor[];
  onClose: () => void;
  onSaved: (id: string, name: string) => void | Promise<void>;
}) {
  const uid = useId();
  const [name, setName] = useState(group?.name ?? "");
  const [color, setColor] = useState<GroupColor>(
    group?.color ??
      groupColors.find((c) => !usedColors.includes(c)) ??
      groupColors[usedColors.length % groupColors.length]!,
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const values = { name, color };
    const local = invitationGroupSchema.safeParse(values);
    if (!local.success) {
      setErrors(fieldErrors(local.error));
      setMessage(g.invalid);
      return;
    }
    startTransition(async () => {
      try {
        const res = await saveInvitationGroup(group?.id ?? null, values);
        if (!res.ok) {
          setErrors(res.error === "invalid" ? res.fields : {});
          setMessage(res.error === "invalid" ? g.invalid : g.notFound);
          return;
        }
        await onSaved(res.id, local.data.name);
      } catch {
        setMessage(pl.common.errorGeneric);
        return;
      }
      onClose();
    });
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !pending && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{group ? g.editTitle : g.addTitle}</DialogTitle>
        </DialogHeader>
        <form
          onSubmit={submit}
          noValidate
          className="grid gap-5"
          aria-busy={pending}
        >
          <Field
            id={`${uid}name`}
            label={g.name}
            hint={g.nameHint}
            error={errors.name}
          >
            {(a) => (
              <Input
                {...a}
                className={adminControl}
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={60}
                autoComplete="off"
                autoFocus
              />
            )}
          </Field>

          <div className="grid gap-2">
            <Label id={`${uid}color`}>{g.color}</Label>
            <RadioGroupPrimitive.Root
              aria-labelledby={`${uid}color`}
              value={color}
              onValueChange={(v) => setColor(v as GroupColor)}
              orientation="horizontal"
              className="flex flex-wrap gap-1"
            >
              {groupPalette.map((c) => (
                <RadioGroupPrimitive.Item
                  key={c}
                  value={c}
                  aria-label={g.colors[c]}
                  title={g.colors[c]}
                  className="group/swatch grid size-11 place-items-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <span
                    className={cn(
                      "grid size-8 place-items-center rounded-full ring-offset-2 ring-offset-background transition-shadow group-data-[state=checked]/swatch:ring-2 group-data-[state=checked]/swatch:ring-foreground",
                      groupColorStyles[c].dot,
                    )}
                  >
                    <Check
                      aria-hidden
                      className={cn(
                        "size-4 opacity-0 group-data-[state=checked]/swatch:opacity-100",
                        groupTick(c),
                      )}
                    />
                  </span>
                </RadioGroupPrimitive.Item>
              ))}
            </RadioGroupPrimitive.Root>
          </div>

          <DialogFooter className="items-center gap-2">
            <p role="status" className="mr-auto text-sm text-destructive">
              {message}
            </p>
            <Button
              type="button"
              variant="outline"
              className={adminButton}
              onClick={onClose}
              disabled={pending}
            >
              {pl.common.cancel}
            </Button>
            <Button type="submit" className={adminButton} disabled={pending}>
              {pending ? g.saving : group ? g.save : g.create}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
