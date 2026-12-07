"use client";

import { Minus, Plus, RotateCw, Trash2, UserMinus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { pl } from "@/content/pl";
import type { SeatingPlan, SeatingTable } from "@/lib/admin/seating";
import {
  chairsOf,
  displayNumbers,
  SEAT_LIMITS,
  type Piece,
} from "@/lib/seating/geometry";
import { fullName } from "./guest-list";
import type { Selection } from "./plan-canvas";

const t = pl.admin.tables;

export type TableInput = {
  tableId: string;
  name: string;
  number: number | null;
  notes: string | null;
};

/** Details and actions for what is selected on the plan. */
export function SelectionPanel({
  plan,
  selection,
  onUpdateTable,
  onUpdatePiece,
  onRotate,
  onDeleteRequest,
  onUnseat,
}: {
  plan: SeatingPlan;
  selection: Selection;
  onUpdateTable: (input: TableInput) => void;
  onUpdatePiece: (pieceId: string, seats: number, endSeats: boolean) => void;
  onRotate: (piece: Piece) => void;
  onDeleteRequest: (pieceId: string) => void;
  onUnseat: (guestId: string) => void;
}) {
  if (selection?.kind === "piece") {
    const piece = plan.pieces.find((p) => p.id === selection.id);
    const table = piece && plan.tables.find((x) => x.id === piece.tableId);
    if (!piece || !table) return <Hint text={t.hintIdle} />;
    const group = plan.pieces.filter((p) => p.tableId === table.id);
    const chairs = group.flatMap((p) =>
      chairsOf(p, plan.pieces).filter((c) => !c.hidden),
    );
    const used = plan.seats.filter((s) =>
      group.some((p) => p.id === s.pieceId),
    ).length;
    const limits = SEAT_LIMITS[piece.shape];
    return (
      <div className="grid gap-6 md:grid-cols-[1fr_auto]">
        <TableFields
          key={table.id}
          table={table}
          seatsLabel={t.tableSeats(used, chairs.length)}
          onSave={onUpdateTable}
        />
        <div className="flex flex-col gap-3 md:min-w-64">
          <p className="text-sm font-medium">
            {t.piece}
            {group.length > 1 && (
              <span className="font-normal text-muted-foreground">
                {" "}
                · {t.pieceOf(group.indexOf(piece) + 1, group.length)}
              </span>
            )}
          </p>
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm">
              {piece.shape === "round" ? t.seatsRound : t.seatsRect}
            </span>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-11"
                aria-label={t.fewer}
                disabled={piece.seats <= limits.min}
                onClick={() =>
                  onUpdatePiece(piece.id, piece.seats - 1, piece.endSeats)
                }
              >
                <Minus aria-hidden />
              </Button>
              <span className="w-8 text-center font-medium tabular-nums">
                {piece.seats}
              </span>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-11"
                aria-label={t.more}
                disabled={piece.seats >= limits.max}
                onClick={() =>
                  onUpdatePiece(piece.id, piece.seats + 1, piece.endSeats)
                }
              >
                <Plus aria-hidden />
              </Button>
            </div>
          </div>
          {piece.shape === "rect" && (
            <Label className="flex min-h-11 items-center justify-between gap-3 font-normal">
              {t.endSeats}
              <Switch
                checked={piece.endSeats}
                onCheckedChange={(v) => onUpdatePiece(piece.id, piece.seats, v)}
              />
            </Label>
          )}
          <div className="flex flex-wrap gap-2">
            {piece.shape === "rect" && (
              <Button
                type="button"
                variant="outline"
                className="min-h-11"
                onClick={() => onRotate(piece)}
              >
                <RotateCw aria-hidden />
                {t.rotate}
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              className="min-h-11 text-destructive hover:text-destructive"
              onClick={() => onDeleteRequest(piece.id)}
            >
              <Trash2 aria-hidden />
              {t.deletePiece}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (selection?.kind === "chair") {
    const piece = plan.pieces.find((p) => p.id === selection.pieceId);
    if (!piece) return <Hint text={t.hintIdle} />;
    const group = plan.pieces.filter((p) => p.tableId === piece.tableId);
    const n =
      displayNumbers(group, plan.pieces).get(
        `${selection.pieceId}:${selection.seat}`,
      ) ?? 0;
    const table = plan.tables.find((x) => x.id === piece.tableId);
    const seat = plan.seats.find(
      (s) => s.pieceId === selection.pieceId && s.seat === selection.seat,
    );
    const guest = seat && plan.guests.find((g) => g.id === seat.guestId);
    return (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">
            {table && t.tableLabel(table.number, table.name)} · {t.seat(n)}
          </p>
          <p className="text-lg font-medium">
            {guest ? fullName(guest) : t.emptySeat}
          </p>
          {!guest && (
            <p className="text-sm text-muted-foreground">{t.emptySeatHint}</p>
          )}
          {guest?.status === "declined" && (
            <p className="text-sm text-warning">{t.declinedWarning}</p>
          )}
        </div>
        {guest && (
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            onClick={() => onUnseat(guest.id)}
          >
            <UserMinus aria-hidden />
            {t.unseat}
          </Button>
        )}
      </div>
    );
  }

  if (selection?.kind === "guest") {
    const guest = plan.guests.find((g) => g.id === selection.id);
    if (guest) return <Hint text={t.hintPick(fullName(guest))} strong />;
  }

  return <Hint text={t.hintIdle} />;
}

function Hint({ text, strong }: { text: string; strong?: boolean }) {
  return (
    <p
      aria-live="polite"
      className={strong ? "font-medium" : "text-sm text-muted-foreground"}
    >
      {text}
    </p>
  );
}

function TableFields({
  table,
  seatsLabel,
  onSave,
}: {
  table: SeatingTable;
  seatsLabel: string;
  onSave: (input: TableInput) => void;
}) {
  const [name, setName] = useState(table.name);
  const [number, setNumber] = useState(table.number?.toString() ?? "");
  const [notes, setNotes] = useState(table.notes ?? "");

  const save = () => {
    const trimmed = name.trim();
    const num = number.trim() === "" ? null : Number(number);
    const input = {
      tableId: table.id,
      name: trimmed || table.name,
      number:
        num != null && Number.isInteger(num) && num >= 1 && num <= 999
          ? num
          : table.number,
      notes: notes.trim() || null,
    };
    if (!trimmed) setName(table.name);
    if (
      input.name !== table.name ||
      input.number !== table.number ||
      input.notes !== table.notes
    ) {
      onSave(input);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-sm font-medium">{t.table}</p>
        <p className="text-sm text-muted-foreground tabular-nums">
          {seatsLabel}
        </p>
      </div>
      <div className="grid grid-cols-[6rem_1fr] gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="table-number">{t.tableNumber}</Label>
          <Input
            id="table-number"
            inputMode="numeric"
            value={number}
            onChange={(e) => setNumber(e.target.value.replace(/\D/g, ""))}
            onBlur={save}
            maxLength={3}
            className="min-h-11"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="table-name">{t.tableName}</Label>
          <Input
            id="table-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={save}
            maxLength={40}
            className="min-h-11"
          />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="table-notes">{t.notes}</Label>
        <Textarea
          id="table-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          onBlur={save}
          maxLength={500}
          rows={2}
        />
      </div>
    </div>
  );
}
