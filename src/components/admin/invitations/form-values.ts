/** Form state shapes shared by the server pages and the client form. */
export type InvitationFormGuest = {
  id?: string;
  firstName: string;
  lastName: string;
  isChild: boolean;
  childAge: string;
  email: string;
  phone: string;
  isPlusOne: boolean;
  emailOptIn: boolean;
  smsOptIn: boolean;
};

export type InvitationFormValues = {
  displayName: string;
  salutation: string;
  maxGuests: string;
  allowPlusOne: boolean;
  /** Preferences the guests are asked about. */
  showDiet: boolean;
  showAccommodation: boolean;
  showNotes: boolean;
  notesAdmin: string;
  /** "" = no group. */
  groupId: string;
  eventIds: string[];
  /** "" = no hotel on the invitation. */
  accommodationId: string;
  /** Preset hotel answer shown to the guests until they save their own. */
  defaultNeedsAccommodation: boolean;
  /** Preset nights, YYYY-MM-DD (the evening each starts). */
  defaultAccommodationNights: string[];
  guests: InvitationFormGuest[];
};

export const emptyGuest = (): InvitationFormGuest => ({
  firstName: "",
  lastName: "",
  isChild: false,
  childAge: "",
  email: "",
  phone: "",
  isPlusOne: false,
  emailOptIn: false,
  smsOptIn: false,
});
