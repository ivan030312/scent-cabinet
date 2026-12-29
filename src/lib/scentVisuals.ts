import type { BottleCategory, Perfume } from "../types";

export type BottleSilhouette =
  | "lv_cylinder"
  | "oval_medallion"
  | "faceted_square"
  | "tall_apothecary"
  | "decant_vial";

export type CapFinish = "obsidian" | "brass" | "silver" | "wood";

export interface ScentPalette {
  id: string;
  labelZh: string;
  juiceTop: string;
  juiceBottom: string;
  meniscus: string;
  auraLight: string;
  auraDark: string;
  dotColor: string;
  accentTintLight: string;
  accentTintDark: string;
}

const FAMILY_PALETTES: Record<string, ScentPalette> = {
  citrus: {
    id: "citrus",
    labelZh: "日光柑橘",
    juiceTop: "#F6E299",
    juiceBottom: "#D69E36",
    meniscus: "#FFF5CE",
    auraLight: "rgba(218, 165, 58, 0.14)",
    auraDark: "rgba(232, 185, 84, 0.16)",
    dotColor: "#C8932E",
    accentTintLight: "rgba(214, 158, 54, 0.11)",
    accentTintDark: "rgba(232, 185, 84, 0.15)",
  },
  tea: {
    id: "tea",
    labelZh: "青葉茶韻",
    juiceTop: "#C5DFC6",
    juiceBottom: "#5F8F76",
    meniscus: "#EBF6EC",
    auraLight: "rgba(72, 132, 102, 0.13)",
    auraDark: "rgba(98, 184, 148, 0.16)",
    dotColor: "#3F7B60",
    accentTintLight: "rgba(63, 123, 96, 0.1)",
    accentTintDark: "rgba(98, 184, 148, 0.14)",
  },
  wood: {
    id: "wood",
    labelZh: "沉靜木質",
    juiceTop: "#E3C59B",
    juiceBottom: "#9A693E",
    meniscus: "#F6E6CF",
    auraLight: "rgba(154, 105, 62, 0.13)",
    auraDark: "rgba(196, 144, 92, 0.16)",
    dotColor: "#9A693E",
    accentTintLight: "rgba(154, 105, 62, 0.1)",
    accentTintDark: "rgba(196, 144, 92, 0.14)",
  },
  amber: {
    id: "amber",
    labelZh: "暖金琥珀",
    juiceTop: "#EBC07E",
    juiceBottom: "#A55B24",
    meniscus: "#FCE4BE",
    auraLight: "rgba(181, 104, 42, 0.14)",
    auraDark: "rgba(218, 146, 72, 0.18)",
    dotColor: "#B5682A",
    accentTintLight: "rgba(181, 104, 42, 0.11)",
    accentTintDark: "rgba(218, 146, 72, 0.15)",
  },
  oud: {
    id: "oud",
    labelZh: "深沉烏木",
    juiceTop: "#C68B66",
    juiceBottom: "#5C2A1E",
    meniscus: "#E6BCA0",
    auraLight: "rgba(118, 56, 42, 0.14)",
    auraDark: "rgba(188, 108, 84, 0.18)",
    dotColor: "#7E3C2B",
    accentTintLight: "rgba(126, 60, 43, 0.11)",
    accentTintDark: "rgba(188, 108, 84, 0.15)",
  },
  musk: {
    id: "musk",
    labelZh: "貼膚白麝",
    juiceTop: "#EFECE6",
    juiceBottom: "#C4BDB0",
    meniscus: "#FFFFFF",
    auraLight: "rgba(152, 142, 126, 0.12)",
    auraDark: "rgba(212, 204, 190, 0.13)",
    dotColor: "#8A8275",
    accentTintLight: "rgba(138, 130, 117, 0.1)",
    accentTintDark: "rgba(212, 204, 190, 0.12)",
  },
  mineral: {
    id: "mineral",
    labelZh: "冷冽礦物",
    juiceTop: "#CDE4E8",
    juiceBottom: "#6797A5",
    meniscus: "#ECF7F9",
    auraLight: "rgba(74, 134, 152, 0.13)",
    auraDark: "rgba(112, 178, 196, 0.16)",
    dotColor: "#488698",
    accentTintLight: "rgba(72, 134, 152, 0.1)",
    accentTintDark: "rgba(112, 178, 196, 0.14)",
  },
  floral: {
    id: "floral",
    labelZh: "花瓣晨露",
    juiceTop: "#F2D1CE",
    juiceBottom: "#B87272",
    meniscus: "#FDECEB",
    auraLight: "rgba(184, 114, 114, 0.13)",
    auraDark: "rgba(212, 144, 144, 0.16)",
    dotColor: "#A86262",
    accentTintLight: "rgba(168, 98, 98, 0.1)",
    accentTintDark: "rgba(212, 144, 144, 0.14)",
  },
  sweet: {
    id: "sweet",
    labelZh: "絲絨暖甜",
    juiceTop: "#ECCFA1",
    juiceBottom: "#B67A44",
    meniscus: "#FBF0D9",
    auraLight: "rgba(182, 122, 68, 0.14)",
    auraDark: "rgba(218, 160, 102, 0.17)",
    dotColor: "#AD6F39",
    accentTintLight: "rgba(173, 111, 57, 0.11)",
    accentTintDark: "rgba(218, 160, 102, 0.15)",
  },
};

export function getScentPalette(
  family?: string,
  notes?: string[],
  name?: string
): ScentPalette {
  const f = (family ?? "").toLowerCase();
  const joined = `${f} ${(notes ?? []).join(" ")} ${name ?? ""}`.toLowerCase();

  if (f.includes("oud") || joined.includes("oud satin") || joined.includes("ombre nomade")) {
    return FAMILY_PALETTES.oud;
  }
  if (f.includes("green") || joined.includes("wulong") || joined.includes("black tea") || joined.includes("oolong") || joined.includes("matcha") || joined.includes("fig leaf") || joined.includes("mint")) {
    if (f.includes("citrus") && !joined.includes("tea") && !joined.includes("mint")) {
      return FAMILY_PALETTES.citrus;
    }
    return FAMILY_PALETTES.tea;
  }
  if (f.includes("citrus") || joined.includes("afternoon swim") || joined.includes("imagination") || joined.includes("mandarin") || joined.includes("neroli") || joined.includes("yuzu")) {
    return FAMILY_PALETTES.citrus;
  }
  if (f.includes("salt") || f.includes("mineral") || f.includes("marine") || f.includes("aquatic") || joined.includes("sea salt") || joined.includes("silver mountain")) {
    return FAMILY_PALETTES.mineral;
  }
  if (f.includes("amber") || f.includes("resin") || f.includes("spice") || f.includes("smoke") || f.includes("leather")) {
    return FAMILY_PALETTES.amber;
  }
  if (f.includes("sweet") || f.includes("vanilla") || f.includes("gourmand")) {
    return FAMILY_PALETTES.sweet;
  }
  if (f.includes("petal") || f.includes("bloom") || f.includes("floral") || f.includes("rose") || joined.includes("osmanthus")) {
    return FAMILY_PALETTES.floral;
  }
  if (f.includes("musk") || f.includes("powder") || f.includes("skin")) {
    return FAMILY_PALETTES.musk;
  }
  if (f.includes("wood") || f.includes("root")) {
    return FAMILY_PALETTES.wood;
  }
  return FAMILY_PALETTES.wood;
}

export function getBottleSilhouette(
  brand: string,
  category?: BottleCategory,
  bottleMl?: number
): BottleSilhouette {
  if (category === "decant" || (typeof bottleMl === "number" && bottleMl <= 15)) {
    return "decant_vial";
  }
  const b = brand.toLowerCase();
  if (b.includes("louis vuitton")) return "lv_cylinder";
  if (
    b.includes("diptyque") ||
    b.includes("guerlain") ||
    b.includes("penhaligon") ||
    b.includes("acqua di parma")
  ) {
    return "oval_medallion";
  }
  if (
    b.includes("le labo") ||
    b.includes("byredo") ||
    b.includes("nonfiction") ||
    b.includes("shiro") ||
    b.includes("aux paradis") ||
    b.includes("essential") ||
    b.includes("margiela") ||
    b.includes("jo malone") ||
    b.includes("aesop") ||
    b.includes("etat libre")
  ) {
    return "tall_apothecary";
  }
  return "faceted_square";
}

export function getCapFinish(brand: string, silhouette: BottleSilhouette): CapFinish {
  const b = brand.toLowerCase();
  if (silhouette === "decant_vial") return "silver";
  if (b.includes("louis vuitton") || b.includes("diptyque") || b.includes("byredo") || b.includes("chanel") || b.includes("nonfiction") || b.includes("bdk")) {
    return "obsidian";
  }
  if (
    b.includes("nishane") ||
    b.includes("maison francis") ||
    b.includes("mfk") ||
    b.includes("guerlain") ||
    b.includes("xerjoff") ||
    b.includes("initio") ||
    b.includes("rochas") ||
    b.includes("penhaligon")
  ) {
    return "brass";
  }
  if (b.includes("tam dao") || b.includes("ds & durga") || b.includes("aesop")) {
    return "wood";
  }
  return "silver";
}

export function getHouseMonogram(brand: string): string {
  const b = brand.trim();
  const low = b.toLowerCase();
  if (low.includes("louis vuitton")) return "LV";
  if (low.includes("maison francis")) return "MFK";
  if (low.includes("maison martin margiela") || low.includes("maison margiela")) return "MMM";
  if (low.includes("etat libre")) return "ELDO";
  if (low.includes("parfums de marly")) return "PDM";
  if (low.includes("jean paul gaultier")) return "JPG";
  if (low.includes("yves saint laurent")) return "YSL";
  if (low.includes("tom ford")) return "TF";
  if (low.includes("bdk")) return "BDK";
  if (low.includes("le labo")) return "LL";
  if (low.includes("diptyque")) return "DIP";
  if (low.includes("nishane")) return "NSH";
  if (low.includes("chanel")) return "CH";
  if (low.includes("guerlain")) return "G";
  if (low.includes("bvlgari")) return "BVL";
  if (low.includes("nonfiction")) return "NF";
  if (low.includes("shiro")) return "SHR";
  if (low.includes("aux paradis")) return "AP";
  if (low.includes("essential")) return "EP";
  if (low.includes("byredo")) return "BYR";
  if (low.includes("creed")) return "CRD";
  if (low.includes("initio")) return "INI";
  if (low.includes("xerjoff")) return "XJ";
  if (low.includes("rochas")) return "RCH";
  if (low.includes("jo malone")) return "JM";

  const words = b.split(/[\s-]+/).filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return b.slice(0, 3).toUpperCase();
}

export function getPerfumeFlatNotes(p: Perfume): string[] {
  return [...p.pyramid.top, ...p.pyramid.heart, ...p.pyramid.base];
}
