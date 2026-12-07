"use client";

import { Circle, RectangleHorizontal } from "lucide-react";
import { useCallback, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  addPiece,
  assignSeat,
  deletePiece,
  movePiece,
  unassignSeat,
  updatePiece,
  updateTable,
  type SeatingResult,
} from "@/app/admin/(panel)/stoly/actions";
import { Frame, FramePanel } from "@/components/reui/frame";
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
import { pl } from "@/content/pl";
import type { SeatingGuest, SeatingPlan } from "@/lib/admin/seating";
import { chairsOf, snapPosition, type Piece } from "@/lib/seating/geometry";
import { fullName, GuestList } from "./guest-list";
import { PlanCanvas, type Selection } from "./plan-canvas";
import { SelectionPanel } from "./selection-panel";
import { useGuestDrag, type GuestDrop } from "./use-guest-drag";

const t = pl.admin.tables;

/** Local mirror of assignSeat: seat, swap with a seated guest, or bump. */
function withAssignment(
  plan: SeatingPlan,
  guestId: string,
  pieceId: string,
  seat: string,
): SeatingPlan {
  const prev = plan.seats.find((s) => s.guestId === guestId);
  const occ = plan.seats.find((s) => s.pieceId === pieceId && s.seat === seat);
  if (occ?.guestId === guestId) return plan;
  const seats = plan.seats.filter((s) => s.guestId !== guestId && s !== occ);
  seats.push({ guestId, pieceId, seat });
  if (occ && prev)
    seats.push({
      guestId: occ.guestId,
      pieceId: prev.pieceId,
      seat: prev.seat,
    });
  return { ...plan, seats };
}

export function SeatingPlanner({ initialPlan }: { initialPlan: SeatingPlan }) {
  const [plan, setPlanState] = useState(initialPlan);
  const planRef = useRef(initialPlan);
  const setPlan = useCallback((p: SeatingPlan) => {
    planRef.current = p;
    setPlanState(p);
  }, []);
  const [rawSelection, setSelection] = useState<Selection>(null);
  const [confirmPieceId, setConfirmPieceId] = useState<string | null>(null);
  const centerRef = useRef({ x: 0, y: 0 });
  const queue = useRef<Promise<void>>(Promise.resolve());

  /**
   * Runs mutations one at a time: shows the optimistic plan at once, then
   * the server's plan (or the previous one again on failure).
   */
  const run = useCallback(
    (
      call: () => Promise<SeatingResult>,
      optimistic?: (p: SeatingPlan) => SeatingPlan,
    ) => {
      const before = planRef.current;
      if (optimistic) setPlan(optimistic(before));
      queue.current = queue.current.then(async () => {
        try {
          const res = await call();
          if (res.ok) {
            setPlan(res.plan);
            if (res.unseated.length > 0)
              toast.warning(t.unseatedToast(res.unseated));
          } else {
            setPlan(before);
            toast.error(res.error === "overlap" ? t.overlapError : t.saveError);
          }
        } catch {
          setPlan(before);
          toast.error(t.saveError);
        }
      });
    },
    [setPlan],
  );

  // A selection whose target disappeared (deleted piece, seated guest…)
  // reads as no selection.
  const selection: Selection =
    rawSelection &&
    ((rawSelection.kind === "piece" &&
      !plan.pieces.some((p) => p.id === rawSelection.id)) ||
      (rawSelection.kind === "chair" &&
        !plan.pieces.some((p) => p.id === rawSelection.pieceId)) ||
      (rawSelection.kind === "guest" &&
        plan.seats.some((s) => s.guestId === rawSelection.id)))
      ? null
      : rawSelection;

  const seatedIds = useMemo(
    () => new Set(plan.seats.map((s) => s.guestId)),
    [plan.seats],
  );
  const unseated = useMemo(
    () => plan.guests.filter((g) => !seatedIds.has(g.id)),
    [plan.guests, seatedIds],
  );
  const chairCount = useMemo(
    () =>
      plan.pieces.reduce(
        (n, p) => n + chairsOf(p, plan.pieces).filter((c) => !c.hidden).length,
        0,
      ),
    [plan.pieces],
  );

  const assign = useCallback(
    (guestId: string, pieceId: string, seat: string) =>
      run(
        () => assignSeat({ guestId, pieceId, seat }),
        (p) => withAssignment(p, guestId, pieceId, seat),
      ),
    [run],
  );
  const unseat = useCallback(
    (guestId: string) =>
      run(
        () => unassignSeat({ guestId }),
        (p) => ({ ...p, seats: p.seats.filter((s) => s.guestId !== guestId) }),
      ),
    [run],
  );

  const onGuestDrop = useCallback(
    (guestId: string, drop: GuestDrop) => {
      if (drop.kind === "chair") assign(guestId, drop.pieceId, drop.seat);
      else if (drop.kind === "outside" && seatedIds.has(guestId))
        unseat(guestId);
    },
    [assign, unseat, seatedIds],
  );
  const { drag, start } = useGuestDrag(onGuestDrop);

  const pickedId = selection?.kind === "guest" ? selection.id : null;
  const togglePick = (g: SeatingGuest) =>
    setSelection(pickedId === g.id ? null : { kind: "guest", id: g.id });

  const onChairActivate = (pieceId: string, seat: string) => {
    if (pickedId) {
      assign(pickedId, pieceId, seat);
      setSelection(null);
    } else {
      setSelection({ kind: "chair", pieceId, seat });
    }
  };

  const onMovePiece = (
    pieceId: string,
    x: number,
    y: number,
    rotation: 0 | 90,
  ) =>
    run(
      () => movePiece({ pieceId, x, y, rotation }),
      (p) => {
        const piece = p.pieces.find((q) => q.id === pieceId);
        if (!piece) return p;
        const moved: Piece = { ...piece, x, y, rotation };
        const snap = snapPosition(
          moved,
          p.pieces.filter((q) => q.id !== pieceId),
        );
        return {
          ...p,
          pieces: p.pieces.map((q) =>
            q.id === pieceId ? { ...moved, x: snap.x, y: snap.y } : q,
          ),
        };
      },
    );

  const add = (shape: Piece["shape"]) =>
    run(() =>
      addPiece({ shape, x: centerRef.current.x, y: centerRef.current.y }),
    );

  const confirmSeats = confirmPieceId
    ? plan.seats.filter((s) => s.pieceId === confirmPieceId).length
    : 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground tabular-nums">
          <span>{t.seatedStats(seatedIds.size, plan.guests.length)}</span>
          <span>{t.chairsStats(plan.seats.length, chairCount)}</span>
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            onClick={() => add("round")}
          >
            <Circle aria-hidden />
            {t.addRound}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            onClick={() => add("rect")}
          >
            <RectangleHorizontal aria-hidden />
            {t.addRect}
          </Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[17rem_minmax(0,1fr)]">
        <Frame spacing="sm" dense className="order-2 lg:order-1">
          <FramePanel className="flex min-h-0 flex-col">
            <GuestList
              guests={unseated}
              pickedId={pickedId}
              onPick={togglePick}
              onPointerDown={(e, g) =>
                start(e, g.id, fullName(g), () => togglePick(g))
              }
            />
          </FramePanel>
        </Frame>

        <div className="order-1 flex min-w-0 flex-col gap-4 lg:order-2">
          <Frame dense>
            <FramePanel className="overflow-hidden p-0">
              <PlanCanvas
                plan={plan}
                selection={selection}
                picking={pickedId !== null}
                centerRef={centerRef}
                onSelect={setSelection}
                onMovePiece={onMovePiece}
                onChairActivate={onChairActivate}
                onGuestPointerDown={start}
                onDeleteRequest={setConfirmPieceId}
              />
            </FramePanel>
          </Frame>
          <Frame spacing="sm" dense>
            <FramePanel>
              <SelectionPanel
                plan={plan}
                selection={selection}
                onUpdateTable={(input) => run(() => updateTable(input))}
                onUpdatePiece={(pieceId, seats, endSeats) =>
                  run(() => updatePiece({ pieceId, seats, endSeats }))
                }
                onRotate={(piece) =>
                  onMovePiece(
                    piece.id,
                    piece.x,
                    piece.y,
                    piece.rotation === 0 ? 90 : 0,
                  )
                }
                onDeleteRequest={setConfirmPieceId}
                onUnseat={unseat}
              />
            </FramePanel>
          </Frame>
        </div>
      </div>

      {drag && (
        <div
          aria-hidden
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-[calc(100%+8px)] rounded-md border bg-popover px-3 py-1.5 text-sm font-medium text-popover-foreground shadow-md"
          style={{ left: drag.x, top: drag.y }}
        >
          {drag.label}
        </div>
      )}

      <AlertDialog
        open={confirmPieceId !== null}
        onOpenChange={(open) => !open && setConfirmPieceId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.deleteTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              {t.deleteBody(confirmSeats)}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="min-h-11">
              {t.cancel}
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              className="min-h-11"
              onClick={() => {
                const pieceId = confirmPieceId;
                if (!pieceId) return;
                setConfirmPieceId(null);
                setSelection(null);
                run(() => deletePiece({ pieceId }));
              }}
            >
              {t.confirmDelete}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
