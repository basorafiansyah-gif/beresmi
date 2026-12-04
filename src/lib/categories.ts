export const OFFICIAL_CATEGORIES = [
  "Tukang Bangunan",
  "Servis AC/Elektronik",
  "Jasa Jahit",
  "Sedot WC",
  "Tukang Ledeng/Pipa",
  "Servis Motor/Mobil Panggilan",
] as const;

export type ServiceCategory = (typeof OFFICIAL_CATEGORIES)[number];

export interface CategoryMeta {
  name: ServiceCategory;
  slug: string;
  icon_url: string;
  shortDesc: string;
}

export const CATEGORY_LIST: CategoryMeta[] = [
  {
    name: "Tukang Bangunan",
    slug: "tukang-bangunan",
    icon_url: "/icons/categories/tukang-bangunan.svg",
    shortDesc: "Renovasi, keramik, atap bocor, cat",
  },
  {
    name: "Servis AC/Elektronik",
    slug: "servis-ac-elektronik",
    icon_url: "/icons/categories/servis-ac-elektronik.svg",
    shortDesc: "Cuci AC, isi freon, kulkas, mesin cuci",
  },
  {
    name: "Jasa Jahit",
    slug: "jasa-jahit",
    icon_url: "/icons/categories/jasa-jahit.svg",
    shortDesc: "Jahit baju, seragam, vermak cepat",
  },
  {
    name: "Sedot WC",
    slug: "sedot-wc",
    icon_url: "/icons/categories/sedot-wc.svg",
    shortDesc: "Sedot septic tank & saluran mampet",
  },
  {
    name: "Tukang Ledeng/Pipa",
    slug: "tukang-ledeng-pipa",
    icon_url: "/icons/categories/tukang-ledeng-pipa.svg",
    shortDesc: "Pipa bocor, pompa air, kran & tandon",
  },
  {
    name: "Servis Motor/Mobil Panggilan",
    slug: "servis-motor-mobil-panggilan",
    icon_url: "/icons/categories/servis-motor-mobil-panggilan.svg",
    shortDesc: "Mogok darurat, ganti oli, aki panggilan",
  },
];

export function isOfficialCategory(value: string): value is ServiceCategory {
  return (OFFICIAL_CATEGORIES as readonly string[]).includes(value);
}
