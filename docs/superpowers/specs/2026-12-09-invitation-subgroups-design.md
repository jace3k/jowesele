# Invitation subgroups

**Why.** In the group view the couple wants to see at a glance whether a small
cluster (closest family, an uncle and his children's separate invitations) has
already responded.

**Design.**

- A subgroup is a colour inside one group; it has no name. An invitation is in
  at most one. Create it by ticking tiles of one group (or from a tile's menu).
- Tiles are dragged to reorder or to move between subgroups of the same group;
  subgroups are dragged by their handle. The menus do the same for phones and
  the keyboard. Loose tiles come after the subgroups.
- Changing an invitation's group takes it out of its subgroup. An empty
  subgroup is deleted.
- Reordering is off while the list is filtered. The group view uses the manual
  order (unplaced tiles last, by name); the table keeps its own sorting.

**Approaches.** Nested groups would force names onto subgroups. A colour tag on
the invitation couldn't give two clusters one colour, or store their order.
Picked: an `invitation_subgroups` table plus `subgroup_id` and `board_order` on
invitations.
