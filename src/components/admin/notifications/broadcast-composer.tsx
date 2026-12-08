"use client";

import { Loader2, Mail, MessageSquareText, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { cn } from "cn";
import {
  previewBroadcast,
  sendBroadcast,
  type BroadcastPreview,
} from "@/app/admin/(panel)/powiadomienia/actions";
import { adminButton } from "@/components/admin/controls";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { pl } from "@/content/pl";
import {
  BROADCAST_AUDIENCES,
  BROADCAST_TEMPLATES,
  NOTIFICATION_CHANNELS,
  type BroadcastInput,
} from "@/lib/validation/notifications";

const t = pl.admin.notifications.compose;

type Template = BroadcastInput["template"];
type Audience = BroadcastInput["audience"];
type Channel = BroadcastInput["channels"][number];

const option =
  "flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-sm has-[:checked]:border-primary has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/5 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50";

/**
 * Manual send: template, audience and channels on the left; live recipient
 * counts and a preview (as the first recipient gets it) on the right; sends
 * only after a confirmation naming the number of messages.
 */
export function BroadcastComposer() {
  const router = useRouter();
  const [template, setTemplate] = useState<Template>("rsvp-reminder");
  const [audience, setAudience] = useState<Audience>("unanswered");
  const [channels, setChannels] = useState<Channel[]>(["email", "sms"]);
  // Each answer is tagged with the input it was computed for, so a late
  // answer for an older choice is never shown as the current one.
  const [result, setResult] = useState<{
    key: string;
    preview: BroadcastPreview;
  } | null>(null);
  const [sending, startSend] = useTransition();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const input = { template, audience, channels };
  const key = JSON.stringify(input);

  const latest = useRef(key);
  useEffect(() => {
    latest.current = key;
    void previewBroadcast(JSON.parse(key)).then((preview) => {
      // A late answer for an older choice is dropped.
      if (latest.current === key) setResult({ key, preview });
    });
  }, [key]);

  const loading = result?.key !== key;
  const preview = result?.preview ?? null;

  function chooseTemplate(next: Template) {
    setTemplate(next);
    // A reminder only makes sense for households that haven't answered.
    if (next === "rsvp-reminder") setAudience("unanswered");
    else if (audience === "unanswered") setAudience("attending");
  }

  function toggleChannel(channel: Channel, on: boolean) {
    setChannels((cs) =>
      on ? [...cs, channel] : cs.filter((c) => c !== channel),
    );
  }

  const ready = preview?.ok ? preview : null;
  const total = ready ? ready.counts.email + ready.counts.sms : 0;

  function send() {
    startSend(async () => {
      const res = await sendBroadcast(input);
      setConfirmOpen(false);
      if (res.ok) {
        toast.success(t.queued(res.queued));
        router.refresh();
      } else toast.error(res.error);
    });
  }

  return (
    <section className="grid gap-4 rounded-xl border bg-card p-4 md:p-6">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">{t.title}</h2>
        <p className="text-sm text-muted-foreground">{t.hint}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
        <div className="grid content-start gap-5">
          <fieldset className="grid gap-2">
            <legend className="mb-2 text-sm font-medium">{t.template}</legend>
            <RadioGroup
              value={template}
              onValueChange={(v) => chooseTemplate(v as Template)}
              className="gap-2"
            >
              {BROADCAST_TEMPLATES.map((id) => (
                <Label key={id} className={option}>
                  <RadioGroupItem value={id} />
                  {t.templates[id]}
                </Label>
              ))}
            </RadioGroup>
          </fieldset>

          <fieldset className="grid gap-2">
            <legend className="mb-2 text-sm font-medium">{t.audience}</legend>
            <RadioGroup
              value={audience}
              onValueChange={(v) => setAudience(v as Audience)}
              className="gap-2"
              aria-describedby={
                template === "rsvp-reminder" ? "audience-hint" : undefined
              }
            >
              {BROADCAST_AUDIENCES.map((id) => (
                <Label key={id} className={option}>
                  <RadioGroupItem
                    value={id}
                    disabled={
                      template === "rsvp-reminder" && id !== "unanswered"
                    }
                  />
                  {t.audiences[id]}
                </Label>
              ))}
            </RadioGroup>
            {template === "rsvp-reminder" && (
              <p id="audience-hint" className="text-sm text-muted-foreground">
                {t.reminderOnlyUnanswered}
              </p>
            )}
          </fieldset>

          <fieldset className="grid gap-2">
            <legend className="mb-2 text-sm font-medium">{t.channels}</legend>
            <div className="grid grid-cols-2 gap-2">
              {NOTIFICATION_CHANNELS.map((id) => (
                <Label key={id} className={option}>
                  <Checkbox
                    checked={channels.includes(id)}
                    onCheckedChange={(on) => toggleChannel(id, on === true)}
                  />
                  {t.channelLabels[id]}
                </Label>
              ))}
            </div>
          </fieldset>

          <div aria-live="polite" className="min-h-11 text-sm">
            {preview && !preview.ok ? (
              <p role="alert" className="text-destructive">
                {preview.error}
              </p>
            ) : ready ? (
              <p className={cn(total === 0 && "text-muted-foreground")}>
                {total === 0
                  ? t.noRecipients
                  : t.recipients(
                      ready.counts.email,
                      ready.counts.sms,
                      ready.counts.households,
                    )}
              </p>
            ) : (
              <p className="text-muted-foreground">{t.counting}</p>
            )}
          </div>

          <Button
            type="button"
            className={cn(adminButton, "w-full sm:w-fit")}
            disabled={!ready || total === 0 || loading || sending}
            onClick={() => setConfirmOpen(true)}
          >
            <Send aria-hidden />
            {t.send}
          </Button>
        </div>

        <div
          className={cn(
            "grid min-w-0 content-start gap-4 transition-opacity",
            loading && "opacity-60",
          )}
          aria-busy={loading}
        >
          {ready?.sampleName && (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              {loading && (
                <Loader2 aria-hidden className="size-4 animate-spin" />
              )}
              {t.previewFor(ready.sampleName)}
            </p>
          )}
          {ready?.email && (
            <div className="grid gap-2">
              <h3 className="flex items-center gap-2 text-sm font-medium">
                <Mail aria-hidden className="size-4 text-muted-foreground" />
                {t.emailPreview}
              </h3>
              <p className="text-sm">{t.subject(ready.email.subject)}</p>
              <iframe
                title={t.emailPreview}
                srcDoc={ready.email.html}
                sandbox=""
                className="h-[28rem] w-full rounded-lg border bg-white"
              />
            </div>
          )}
          {ready?.sms && (
            <div className="grid gap-2">
              <h3 className="flex items-center gap-2 text-sm font-medium">
                <MessageSquareText
                  aria-hidden
                  className="size-4 text-muted-foreground"
                />
                {t.smsPreview}
              </h3>
              <p className="max-w-sm rounded-2xl rounded-bl-sm bg-muted px-4 py-3 text-sm break-words whitespace-pre-wrap">
                {ready.sms.text}
              </p>
              <p
                className={cn(
                  "text-sm text-muted-foreground",
                  (ready.sms.segments > 1 || ready.sms.encoding === "ucs2") &&
                    "text-warning",
                )}
              >
                {t.smsStats(
                  ready.sms.length,
                  ready.sms.segments,
                  ready.sms.encoding === "ucs2",
                )}
              </p>
            </div>
          )}
        </div>
      </div>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.confirmTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              {t.confirmBody(total, t.templates[template])}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className={adminButton}>
              {t.cancel}
            </AlertDialogCancel>
            <AlertDialogAction
              className={adminButton}
              disabled={sending}
              onClick={(e) => {
                e.preventDefault();
                send();
              }}
            >
              {sending ? t.sending : t.confirm}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
