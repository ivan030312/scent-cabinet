export type BottleCategory = "full" | "planned" | "decant";

export type Season = "spring" | "summer" | "autumn" | "winter";

export type GymPolicy = "pre_safe" | "post_only" | "avoid";

export type WardPolicy = "briefing_safe" | "interview" | "post_shift" | "avoid";

export type OutfitPalette =
  | "athletic_clean"
  | "workwear_earth"
  | "ivy_knit"
  | "evening_black";

export type OccasionId =
  | "ward"
  | "gym_pre"
  | "gym_post"
  | "campus"
  | "interview"
  | "cafe_date"
  | "summer_casual"
  | "evening_date"
  | "grad_din"
  | "party"
  | "sleep";

export interface NotePyramid {
  top: string[];
  heart: string[];
  base: string[];
}

export interface Perfume {
  id: string;
  brand: string;
  name: string;
  concentration: string;
  category: BottleCategory;
  bottleMl: number;
  remainingMl: number;
  sizeUnconfirmed?: boolean;
  fragranticaRef?: number;
  fragranticaId?: string;
  imageUrl?: string;
  accords?: string[];
  pros?: string[];
  cons?: string[];
  originNote?: string;
  scentoFamily: string;
  scentoSubfamily?: string;
  scentoSlug?: string;
  scentoUrl?: string;
  scentoVerified: boolean;
  pyramid: NotePyramid;
  longevity: string;
  longevityHours: [number, number];
  imagery: string;
  remindsOf: string;
  seasons: Season[];
  tempRangeC: [number, number];
  occasions: OccasionId[];
  palettes: OutfitPalette[];
  outfitFormula: string;
  sprayGuide: string;
  maxSprays: number;
  gymPolicy: GymPolicy;
  wardPolicy: WardPolicy;
  soloOnly?: boolean;
  plannedMeta?: string;
  personalNotes?: string;
}

export interface LayeringRecipe {
  id: string;
  nickname: string;
  subtitle: string;
  baseId: string;
  baseSprays: string;
  topId: string;
  topSprays: string;
  altTopId?: string;
  altNote?: string;
  result: string;
  bestOccasion: string;
  outfitSuggestion: string;
  tempRangeC: [number, number];
  seasons: Season[];
  occasions: OccasionId[];
  planned?: boolean;
  custom?: boolean;
}

export interface WearLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  timestamp: string;
  perfumeIds: string[];
  recipeNickname?: string;
  occasion: OccasionId;
  tempC?: number;
  humidity?: number;
  sprays: number;
  mlUsed: number;
  note?: string;
}

export interface WeatherState {
  tempC: number;
  humidity: number;
  district: string;
  source: "hko_live" | "preset" | "manual";
  updatedAt?: string;
  warning?: string;
}
