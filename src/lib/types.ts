// Types mirror supabase/migrations/0001_init.sql so the local seed and the
// database share one shape.

export type DatePrecision = "exact" | "month" | "year" | "decade" | "unknown";
export type DateQualifier = "on" | "about" | "before" | "after";

/** A date that may only be partly known, e.g. "about 2000". */
export interface FuzzyDate {
  /** ISO date; for partial dates the unknown parts are filled with 01. */
  value: string | null;
  precision: DatePrecision;
  qualifier: DateQualifier;
}

export type NameType =
  | "native"
  | "christian"
  | "title"
  | "nickname"
  | "birth_surname"
  | "married_surname"
  | "surname";

export interface PersonName {
  id?: string;
  type: NameType;
  value: string;
  meaning?: string;
}

export interface Person {
  id: string;
  /** The name most of the family uses for this person. */
  displayName: string;
  names: PersonName[];
  birth: FuzzyDate;
  death?: FuzzyDate;
  isLiving: boolean;
  /** Only set when the family has said; used for words like Mother or Brother. */
  gender?: "female" | "male";
  lineageIds: string[];
  hometown?: string;
  birthplace?: string;
  bio?: string;
  /** Path or URL of the portrait, if one has been set. */
  /** The framed photo on their story page (not the wall card). */
  storyPhoto?: string;
  portrait?: string;
}

export type UnionType = "traditional" | "church" | "court" | "unknown";

export interface Union {
  id: string;
  partnerIds: [string, string];
  types: UnionType[];
  start?: FuzzyDate;
  /** For households with several wives: 1 = first wife, and so on. */
  order?: number;
  story?: string;
}

export type ParentLinkType = "biological" | "adopted" | "step" | "fostered" | "unknown";

export interface ParentLink {
  childId: string;
  parentId: string;
  unionId?: string;
  type: ParentLinkType;
}

export interface Lineage {
  id: string;
  name: string;
  description: string;
}

export interface Media {
  id: string;
  url: string;
  caption: string;
  date?: FuzzyDate;
  personIds: string[];
  uploadedBy?: string;
  uploadedAt: string;
  approved?: boolean;
}

export interface Story {
  id: string;
  title: string;
  body: string;
  toldBy?: string;
  personIds: string[];
  /** Account that wrote it; only they can edit or delete it. */
  authorId?: string;
}

/** A moment in someone's life chronology, kept by them or their parents. */
export interface LifeEvent {
  id: string;
  personId: string;
  date: FuzzyDate;
  title: string;
  note?: string;
}

export interface HistoricalEra {
  id: string;
  name: string;
  start: string;
  end: string;
  note: string;
}

export type NoteTopic = "name" | "date" | "place" | "story" | "photo" | "other";
export interface Note {
  id: string;
  personId: string;
  topic: NoteTopic;
  body: string;
  authorId?: string;
  authorName?: string;
  status: "open" | "fixed";
  createdAt: string;
}

export interface FamilyData {
  lineages: Lineage[];
  people: Person[];
  unions: Union[];
  parentLinks: ParentLink[];
  media: Media[];
  stories: Story[];
  eras: HistoricalEra[];
  lifeEvents?: LifeEvent[];
  notes?: Note[];
}
