import { z } from "zod";
import { SEAT_LIMITS } from "@/lib/seating/geometry";

/**
 * Table planner inputs, validated in the Server Actions (authoritative).
 * Seat counts are checked against the piece's shape on the server, which
 * knows it from the DB.
 */
const coord = z.number().finite().min(-200).max(200);
const uuid = z.uuid();

export const addPieceSchema = z.object({
  shape: z.enum(["round", "rect"]),
  x: coord,
  y: coord,
});

export const movePieceSchema = z.object({
  pieceId: uuid,
  x: coord,
  y: coord,
  rotation: z.union([z.literal(0), z.literal(90)]),
});

export const updatePieceSchema = z.object({
  pieceId: uuid,
  seats: z
    .number()
    .int()
    .min(Math.min(SEAT_LIMITS.round.min, SEAT_LIMITS.rect.min))
    .max(Math.max(SEAT_LIMITS.round.max, SEAT_LIMITS.rect.max)),
  endSeats: z.boolean(),
});

export const pieceIdSchema = z.object({ pieceId: uuid });

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Maksymalnie ${max} znaków`)
    .transform((v) => (v === "" ? null : v));

export const updateTableSchema = z.object({
  tableId: uuid,
  name: z
    .string()
    .trim()
    .min(1, "Podaj nazwę")
    .max(40, "Maksymalnie 40 znaków"),
  number: z.number().int().min(1).max(999).nullable(),
  notes: optionalText(500).nullable(),
});

export const assignSeatSchema = z.object({
  guestId: uuid,
  pieceId: uuid,
  seat: z.string().regex(/^(?:[rab]\d{1,2}|[lr])$/),
});

export const unassignSeatSchema = z.object({ guestId: uuid });
