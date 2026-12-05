/** RSVP answers can be changed until the deadline (no deadline = open). */
export function isRsvpOpen(deadline: Date | null, now: Date): boolean {
  return !deadline || now.getTime() <= deadline.getTime();
}
