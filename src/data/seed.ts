import type { FamilyData } from "@/lib/types";

// Immediate family, as shared by Tochi on 4 December 2026.
// Ages were given rather than birth dates, so the children's birth years are
// stored as "about" a year. Parents' years are worked out from their ages and
// December birthdays (both birthdays still to come on 4 Dec 2026).

export const seed: FamilyData = {
  lineages: [
    {
      id: "onuegbu",
      name: "Onuegbu",
      description: "Dad's line, traced through his father.",
    },
    {
      id: "mums-family",
      name: "Mum's family",
      description: "Mum's line. Her family name and hometown are still to be added.",
    },
  ],
  people: [
    {
      id: "martin",
      displayName: "Martin Chinalu Onuegbu",
      names: [
        { type: "christian", value: "Martin" },
        { type: "native", value: "Chinalu" },
        { type: "surname", value: "Onuegbu" },
      ],
      birth: { value: "1969-12-21", precision: "exact", qualifier: "on" },
      isLiving: true,
      lineageIds: ["onuegbu"],
    },
    {
      id: "ebere",
      displayName: "Ebere Dorothy Onuegbu",
      names: [
        { type: "native", value: "Ebere" },
        { type: "christian", value: "Dorothy" },
        { type: "married_surname", value: "Onuegbu" },
      ],
      birth: { value: "1968-12-13", precision: "exact", qualifier: "on" },
      isLiving: true,
      lineageIds: ["mums-family"],
    },
    {
      id: "onyinyechi",
      displayName: "Onyinyechi Tovia Onuegbu",
      names: [
        { type: "native", value: "Onyinyechi" },
        { type: "christian", value: "Tovia" },
        { type: "surname", value: "Onuegbu" },
      ],
      birth: { value: "2000-01-01", precision: "year", qualifier: "about" },
      isLiving: true,
      lineageIds: ["onuegbu", "mums-family"],
    },
    {
      id: "tochi",
      displayName: "Tochi Elvina Onuegbu",
      names: [
        { type: "native", value: "Tochi" },
        { type: "christian", value: "Elvina" },
        { type: "surname", value: "Onuegbu" },
      ],
      birth: { value: "2003-01-01", precision: "year", qualifier: "about" },
      isLiving: true,
      lineageIds: ["onuegbu", "mums-family"],
    },
    {
      id: "omasirichukwu",
      displayName: "Omasirichukwu Juan Miracle Onuegbu",
      names: [
        { type: "native", value: "Omasirichukwu" },
        { type: "nickname", value: "Oma" },
        { type: "christian", value: "Juan" },
        { type: "christian", value: "Miracle" },
        { type: "surname", value: "Onuegbu" },
      ],
      birth: { value: "2006-01-01", precision: "year", qualifier: "about" },
      isLiving: true,
      lineageIds: ["onuegbu", "mums-family"],
    },
    {
      id: "nwaezeigwe",
      displayName: "Nwaezeigwe David Onuegbu",
      names: [
        { type: "native", value: "Nwaezeigwe" },
        { type: "christian", value: "David" },
        { type: "surname", value: "Onuegbu" },
      ],
      birth: { value: "2014-01-01", precision: "year", qualifier: "about" },
      isLiving: true,
      lineageIds: ["onuegbu", "mums-family"],
    },
  ],
  unions: [
    {
      id: "martin-ebere",
      partnerIds: ["martin", "ebere"],
      types: ["unknown"],
    },
  ],
  parentLinks: ["onyinyechi", "tochi", "omasirichukwu", "nwaezeigwe"].flatMap((childId) => [
    { childId, parentId: "martin", unionId: "martin-ebere", type: "biological" as const },
    { childId, parentId: "ebere", unionId: "martin-ebere", type: "biological" as const },
  ]),
  media: [],
  stories: [],
  eras: [
    {
      id: "independence",
      name: "Nigerian independence",
      start: "1960-10-01",
      end: "1960-10-01",
      note: "Nigeria becomes independent from Britain.",
    },
    {
      id: "civil-war",
      name: "Nigerian Civil War",
      start: "1967-07-06",
      end: "1970-01-15",
      note: "The war over Biafra, fought largely across Igboland.",
    },
    {
      id: "fourth-republic",
      name: "Return to civilian rule",
      start: "1999-05-29",
      end: "1999-05-29",
      note: "Nigeria's Fourth Republic begins.",
    },
  ],
};
