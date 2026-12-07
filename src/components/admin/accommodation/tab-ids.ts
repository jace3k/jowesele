/** `?tab=` values of the Noclegi page. Shared by server and client. */
export const ASSIGN_TAB = "przydzial";
export const PLACES_TAB = "obiekty";
export const ACCOMMODATION_TABS = [ASSIGN_TAB, PLACES_TAB] as const;
export type AccommodationTab = (typeof ACCOMMODATION_TABS)[number];
