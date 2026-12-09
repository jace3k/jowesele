import { relations } from "drizzle-orm";
import { adminUsers } from "./auth";
import { accommodations } from "./content";
import { crewMembers, scheduleItemCrew } from "./crew";
import {
  events,
  invitationEvents,
  rsvpResponses,
  scheduleItems,
} from "./events";
import {
  guestPreferences,
  guests,
  invitationGroups,
  invitationLogistics,
  invitations,
} from "./invitations";
import { seatAssignments, tablePieces, tables } from "./seating";
import { adminTasks } from "./system";

export const adminTasksRelations = relations(adminTasks, ({ one }) => ({
  assignee: one(adminUsers, {
    fields: [adminTasks.assigneeId],
    references: [adminUsers.id],
  }),
}));

export const invitationsRelations = relations(invitations, ({ many, one }) => ({
  guests: many(guests),
  events: many(invitationEvents),
  logistics: one(invitationLogistics),
  group: one(invitationGroups, {
    fields: [invitations.groupId],
    references: [invitationGroups.id],
  }),
  accommodation: one(accommodations, {
    fields: [invitations.accommodationId],
    references: [accommodations.id],
  }),
}));

export const invitationGroupsRelations = relations(
  invitationGroups,
  ({ many }) => ({ invitations: many(invitations) }),
);

export const guestsRelations = relations(guests, ({ one, many }) => ({
  invitation: one(invitations, {
    fields: [guests.invitationId],
    references: [invitations.id],
  }),
  preferences: one(guestPreferences),
  rsvps: many(rsvpResponses),
  seat: one(seatAssignments),
}));

export const guestPreferencesRelations = relations(
  guestPreferences,
  ({ one }) => ({
    guest: one(guests, {
      fields: [guestPreferences.guestId],
      references: [guests.id],
    }),
  }),
);

export const invitationLogisticsRelations = relations(
  invitationLogistics,
  ({ one }) => ({
    invitation: one(invitations, {
      fields: [invitationLogistics.invitationId],
      references: [invitations.id],
    }),
  }),
);

export const eventsRelations = relations(events, ({ many }) => ({
  invitations: many(invitationEvents),
  schedule: many(scheduleItems),
  rsvps: many(rsvpResponses),
}));

export const invitationEventsRelations = relations(
  invitationEvents,
  ({ one }) => ({
    invitation: one(invitations, {
      fields: [invitationEvents.invitationId],
      references: [invitations.id],
    }),
    event: one(events, {
      fields: [invitationEvents.eventId],
      references: [events.id],
    }),
  }),
);

export const rsvpResponsesRelations = relations(rsvpResponses, ({ one }) => ({
  guest: one(guests, {
    fields: [rsvpResponses.guestId],
    references: [guests.id],
  }),
  event: one(events, {
    fields: [rsvpResponses.eventId],
    references: [events.id],
  }),
}));

export const scheduleItemsRelations = relations(
  scheduleItems,
  ({ one, many }) => ({
    event: one(events, {
      fields: [scheduleItems.eventId],
      references: [events.id],
    }),
    crew: many(scheduleItemCrew),
  }),
);

export const crewMembersRelations = relations(crewMembers, ({ many }) => ({
  items: many(scheduleItemCrew),
}));

export const scheduleItemCrewRelations = relations(
  scheduleItemCrew,
  ({ one }) => ({
    item: one(scheduleItems, {
      fields: [scheduleItemCrew.scheduleItemId],
      references: [scheduleItems.id],
    }),
    member: one(crewMembers, {
      fields: [scheduleItemCrew.crewMemberId],
      references: [crewMembers.id],
    }),
  }),
);

export const tablesRelations = relations(tables, ({ many }) => ({
  pieces: many(tablePieces),
}));

export const tablePiecesRelations = relations(tablePieces, ({ one, many }) => ({
  table: one(tables, {
    fields: [tablePieces.tableId],
    references: [tables.id],
  }),
  seats: many(seatAssignments),
}));

export const seatAssignmentsRelations = relations(
  seatAssignments,
  ({ one }) => ({
    guest: one(guests, {
      fields: [seatAssignments.guestId],
      references: [guests.id],
    }),
    piece: one(tablePieces, {
      fields: [seatAssignments.pieceId],
      references: [tablePieces.id],
    }),
  }),
);
