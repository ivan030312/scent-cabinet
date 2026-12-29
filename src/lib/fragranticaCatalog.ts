import type {
  BottleCategory,
  OccasionId,
  OutfitPalette,
  Perfume,
  Season,
} from "../types";
import type { ScentoPortrait } from "./scentoClient";

// Compact tuple stored in public/fragrantica-catalog.json:
// [brand, name, rating, votes, year, top, middle, base, accords, slug]
type RawCatalogTuple = [
  string,
  string,
  number,
  number,
  number,
  string,
  string,
  string,
  string,
  string
];

interface RawCatalogPayload {
  version: string;
  source: string;
  count: number;
  items: RawCatalogTuple[];
}

export interface CatalogEntry {
  id: string;
  brand: string;
  name: string;
  rating: number;
  votes: number;
  year: number;
  top: string[];
  middle: string[];
  base: string[];
  accords: string[];
  fragranticaId?: string;
  imageUrl?: string;
  fragranticaUrl?: string;
  searchNorm: string;
  nameNorm: string;
}

export interface UnifiedPortrait extends ScentoPortrait {
  sourceKind: "fragrantica" | "scento" | "manual";
  fragranticaId?: string;
  imageUrl?: string;
  fragranticaRating?: number;
  fragranticaVotes?: number;
  fragranticaUrl?: string;
  accords?: string[];
}

const FRAGRANTICA_PREFIX = "https://www.fragrantica.com/perfume/";
const FRAGRANTICA_IMG_PREFIX = "https://fimgs.net/mdimg/perfume/375x500.";

function extractNumericId(slug?: string): string | undefined {
  if (!slug) return undefined;
  const m = slug.match(/-(\d+)\.html$/i);
  return m?.[1];
}

const QUERY_ALIASES: Record<string, string> = {
  lv: "louis vuitton",
  mfk: "maison francis kurkdjian",
  pdm: "parfums de marly",
  tf: "tom ford",
  eldo: "etat libre d orange",
  jpg: "jean paul gaultier",
  mm: "maison martin margiela",
  ysl: "yves saint laurent",
  bdk: "bdk parfums",
  ahsee: "allure homme sport eau extreme",
  smw: "silver mountain water",
  br540: "baccarat rouge 540",
  osm: "oud satin mood",
  yosly: "you or someone like you",
};

let catalogPromise: Promise<CatalogEntry[]> | null = null;
let catalogCache: CatalogEntry[] | null = null;

function normalizeText(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function splitNotes(raw: string): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((note) =>
      note
        .split(" ")
        .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ""))
        .join(" ")
    );
}

function expandAliases(rawQuery: string): string {
  const norm = normalizeText(rawQuery);
  if (!norm) return "";
  return norm
    .split(" ")
    .map((tok) => QUERY_ALIASES[tok] ?? tok)
    .join(" ");
}

export function inferFamilyFromAccords(accords: string[], notes: string[]): string {
  const first = (accords[0] ?? "").toLowerCase();
  const joined = `${accords.join(" ")} ${notes.join(" ")}`.toLowerCase();

  if (first.includes("oud")) return "Oud Court";
  if (first.includes("citrus")) return "Sunlit Citrus";
  if (first.includes("woody") || first.includes("earthy")) return "Wood & Root";
  if (first.includes("amber") || first.includes("balsamic")) return "Amber & Resin";
  if (first.includes("vanilla") || first.includes("sweet") || first.includes("caramel"))
    return "Velvet Sweet";
  if (first.includes("musky") || first.includes("soapy")) return "Skin Musk";
  if (first.includes("green") || first.includes("aromatic") || first.includes("herbal"))
    return "Green Leaf";
  if (first.includes("white floral")) return "White Bloom";
  if (first.includes("rose") || first.includes("floral")) return "Petal Garden";
  if (first.includes("spicy")) return "Spice Route";
  if (first.includes("fruity") || first.includes("tropical")) return "Orchard Fruit";
  if (first.includes("marine") || first.includes("aquatic") || first.includes("ozonic"))
    return "Salt & Mineral";
  if (first.includes("powdery") || first.includes("iris")) return "Powder Veil";
  if (first.includes("leather") || first.includes("smoky") || first.includes("tobacco"))
    return "Smoke & Leather";

  if (joined.includes("oud")) return "Oud Court";
  if (joined.includes("sandalwood") || joined.includes("cedar") || joined.includes("vetiver"))
    return "Wood & Root";
  if (joined.includes("bergamot") || joined.includes("lemon") || joined.includes("orange"))
    return "Sunlit Citrus";
  return "Wood & Root";
}

export async function loadFragranticaCatalog(): Promise<CatalogEntry[]> {
  if (catalogCache) return catalogCache;
  if (!catalogPromise) {
    catalogPromise = fetch("./fragrantica-catalog.json")
      .then((res) => {
        if (!res.ok) {
          throw new Error(`無法載入 Fragrantica 香水庫（HTTP ${res.status}）`);
        }
        return res.json() as Promise<RawCatalogPayload>;
      })
      .then((payload) => {
        const parsed: CatalogEntry[] = payload.items.map((t, idx) => {
          const [brand, name, rating, votes, year, top, mid, base, accords, slug] = t;
          const nameNorm = normalizeText(name);
          const searchNorm = `${normalizeText(brand)} ${nameNorm}`;
          const fragranticaId = extractNumericId(slug);
          return {
            id: slug || `fra-${idx}`,
            brand,
            name,
            rating,
            votes,
            year,
            top: splitNotes(top),
            middle: splitNotes(mid),
            base: splitNotes(base),
            accords: accords
              ? accords
                  .split(",")
                  .map((a) => a.trim())
                  .filter(Boolean)
              : [],
            fragranticaId,
            imageUrl: fragranticaId
              ? `${FRAGRANTICA_IMG_PREFIX}${fragranticaId}.jpg`
              : undefined,
            fragranticaUrl: slug ? `${FRAGRANTICA_PREFIX}${slug}` : undefined,
            searchNorm,
            nameNorm,
          };
        });
        catalogCache = parsed;
        return parsed;
      })
      .catch((err) => {
        catalogPromise = null;
        throw err;
      });
  }
  return catalogPromise;
}

export function getCatalogCount(): number {
  return catalogCache?.length ?? 24256;
}

export async function searchFragranticaCatalog(
  rawQuery: string,
  limit = 12
): Promise<CatalogEntry[]> {
  const expanded = expandAliases(rawQuery);
  if (!expanded) return [];
  const tokens = expanded.split(" ").filter(Boolean);
  if (tokens.length === 0) return [];

  const catalog = await loadFragranticaCatalog();
  const scored: Array<{ item: CatalogEntry; score: number }> = [];

  for (const item of catalog) {
    // Fast pre-check: every token must appear somewhere in brand+name
    let allPresent = true;
    for (const tok of tokens) {
      if (!item.searchNorm.includes(tok)) {
        allPresent = false;
        break;
      }
    }
    if (!allPresent) continue;

    let score = 0;
    const words = item.searchNorm.split(" ");
    const nameWords = item.nameNorm.split(" ");

    // Exact perfume name or full "brand name" match
    if (item.nameNorm === expanded || item.searchNorm === expanded) {
      score += 550;
    } else if (item.nameNorm.startsWith(expanded)) {
      score += 320;
    } else if (item.searchNorm.includes(expanded)) {
      score += 240;
    }

    // Whole-word token bonuses (crucial so "Ani X" ranks Nishane Ani X above Manifesto l Elixir!)
    let wholeWordHits = 0;
    let prefixWordHits = 0;
    for (const tok of tokens) {
      if (nameWords.includes(tok) || words.includes(tok)) {
        wholeWordHits++;
      } else if (words.some((w) => w.startsWith(tok))) {
        prefixWordHits++;
      }
    }
    if (wholeWordHits === tokens.length) {
      score += 210;
    } else if (wholeWordHits + prefixWordHits === tokens.length) {
      score += 110;
    } else {
      score += wholeWordHits * 35 + prefixWordHits * 15;
    }

    // Popularity tiebreaker (Fragrantica rating count & rating value)
    score += Math.log10(item.votes + 1) * 22 + item.rating * 6;

    scored.push({ item, score });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.item);
}

export function catalogEntryToPortrait(entry: CatalogEntry): UnifiedPortrait {
  const flatNotes = Array.from(
    new Set([...entry.top, ...entry.middle, ...entry.base])
  );
  const family = inferFamilyFromAccords(entry.accords, flatNotes);
  const isLinear =
    entry.top.length === 0 && entry.base.length === 0 && entry.middle.length > 0;

  const accordText =
    entry.accords.length > 0 ? `主香調：${entry.accords.join(" · ")}` : "";
  const ratingText =
    entry.rating > 0
      ? `Fragrantica 社群評分 ${entry.rating.toFixed(2)}★（${entry.votes.toLocaleString()} 人評）`
      : "";

  return {
    slug: entry.id,
    name: entry.name,
    house: entry.brand,
    year: entry.year > 0 ? entry.year : undefined,
    family,
    lede: [ratingText, accordText].filter(Boolean).join(" ｜ ") || `${entry.brand} – ${entry.name}`,
    isLinear,
    pyramid: {
      top: entry.top,
      heart: entry.middle,
      base: entry.base,
    },
    flatNotes,
    fragranticaId: entry.fragranticaId,
    imageUrl: entry.imageUrl,
    fragranticaRating: entry.rating > 0 ? entry.rating : undefined,
    fragranticaVotes: entry.votes > 0 ? entry.votes : undefined,
    fragranticaUrl: entry.fragranticaUrl,
    accords: entry.accords,
    sourceKind: "fragrantica",
    cite: "Fragrantica Global Perfumes Dataset (CC-BY-4.0)",
  };
}

export function buildFragranticaSearchUrl(query: string): string {
  return `https://www.fragrantica.com/search/?query=${encodeURIComponent(query.trim())}`;
}

export function catalogEntryToCabinetPerfume(
  entry: CatalogEntry,
  options?: {
    category?: BottleCategory;
    bottleMl?: number;
    concentration?: string;
  }
): Perfume {
  const flatNotes = Array.from(new Set([...entry.top, ...entry.middle, ...entry.base]));
  const family = inferFamilyFromAccords(entry.accords, flatNotes);
  const joined = `${entry.accords.join(" ")} ${flatNotes.join(" ")}`.toLowerCase();
  const lowerName = entry.name.toLowerCase();

  const concentration =
    options?.concentration ??
    (lowerName.includes("extrait") || lowerName.includes("elixir")
      ? "Extrait"
      : lowerName.includes("parfum") && !lowerName.includes("eau de parfum")
      ? "Parfum"
      : lowerName.includes("toilette") || lowerName.includes("edt")
      ? "EDT"
      : lowerName.includes("cologne")
      ? "EDC"
      : "EDP");

  const isHeavy =
    ["Oud Court", "Velvet Sweet", "Amber & Resin", "Smoke & Leather"].includes(family) ||
    joined.includes("oud") ||
    joined.includes("tobacco") ||
    joined.includes("leather") ||
    joined.includes("vanilla");

  const isFresh =
    ["Sunlit Citrus", "Green Leaf", "Salt & Mineral", "Skin Musk"].includes(family) ||
    joined.includes("citrus") ||
    joined.includes("aquatic") ||
    joined.includes("mint") ||
    joined.includes("tea");

  const isSkinClean =
    family === "Skin Musk" ||
    family === "Powder Veil" ||
    joined.includes("soapy") ||
    joined.includes("white musk") ||
    joined.includes("clean");

  const seasons: Season[] = isHeavy
    ? ["autumn", "winter"]
    : isFresh
    ? ["spring", "summer", "autumn"]
    : ["spring", "autumn", "winter"];

  const tempRangeC: [number, number] = isHeavy
    ? [8, 22]
    : isFresh
    ? [18, 35]
    : [13, 27];

  const occasions: OccasionId[] = isHeavy
    ? ["evening_date", "grad_din", "party"]
    : isSkinClean
    ? ["campus", "interview", "ward", "gym_post", "sleep"]
    : isFresh
    ? ["campus", "summer_casual", "gym_post", "cafe_date", "interview"]
    : ["campus", "cafe_date", "evening_date", "interview"];

  const palettes: OutfitPalette[] = isHeavy
    ? ["evening_black", "ivy_knit"]
    : isFresh
    ? ["athletic_clean", "workwear_earth"]
    : ["ivy_knit", "workwear_earth"];

  const bottleMl = options?.bottleMl ?? (options?.category === "decant" ? 10 : 50);

  return {
    id: `${entry.id.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-${Date.now().toString(36)}`,
    brand: entry.brand,
    name: entry.name,
    concentration,
    category: options?.category ?? "full",
    bottleMl,
    remainingMl: bottleMl,
    fragranticaRef: entry.rating > 0 ? entry.rating : undefined,
    fragranticaId: entry.fragranticaId,
    imageUrl: entry.imageUrl,
    accords: entry.accords.length > 0 ? entry.accords : undefined,
    scentoFamily: family,
    scentoUrl: entry.fragranticaUrl,
    scentoVerified: false,
    pyramid: {
      top: entry.top,
      heart: entry.middle,
      base: entry.base,
    },
    longevity: isHeavy ? "8–10 小時+" : isFresh ? "4–6 小時" : "6–8 小時",
    longevityHours: isHeavy ? [8, 10] : isFresh ? [4, 6] : [6, 8],
    imagery:
      entry.accords.length > 0
        ? `主香調：${entry.accords.slice(0, 4).join(" · ")}`
        : `${entry.brand} 個人收藏`,
    remindsOf:
      entry.rating > 0
        ? `Fragrantica ${entry.rating.toFixed(2)}★（${entry.votes.toLocaleString()} 人評）`
        : "待補充對比紀錄",
    seasons,
    tempRangeC,
    occasions,
    palettes,
    outfitFormula: isHeavy
      ? "深色大褸 / 西裝 / 針織晚裝穿搭"
      : isFresh
      ? "白 Tee / 淺色恤衫 / 清爽休閒穿搭"
      : "針織 / 大地色工裝 / Smart Casual 穿搭",
    sprayGuide: isHeavy ? "1–2 噴（鎖骨衫內，避免過濃）" : "2–3 噴（胸口 ＋ 頸側）",
    maxSprays: isHeavy ? 2 : 3,
    gymPolicy: isFresh && !isHeavy ? "pre_safe" : isHeavy ? "avoid" : "post_only",
    wardPolicy: isSkinClean ? "briefing_safe" : isHeavy ? "avoid" : "interview",
    personalNotes: "",
  };
}

export const PUBLIC_STARTER_PERFUMES: Perfume[] = [
  {
    id: "starter-bleu-edp",
    brand: "Chanel",
    name: "Bleu de Chanel Eau de Parfum",
    concentration: "EDP",
    category: "full",
    bottleMl: 100,
    remainingMl: 90,
    fragranticaRef: 4.43,
    fragranticaId: "25967",
    imageUrl: "https://fimgs.net/mdimg/perfume/375x500.25967.jpg",
    accords: ["citrus", "amber", "woody", "warm spicy", "aromatic", "fresh spicy"],
    pros: [
      "柑橘琥珀木質極之百搭，返工、見工同約會零失手",
      "EDP 結構圓潤，比 EDT 更有暖意同層次",
      "一年四季冷氣室與微涼天氣都啱噴",
    ],
    cons: [
      "街香度偏高，辨識度不及小眾沙龍",
      "30°C 以上極端濕熱正午建議減至 1–2 噴",
    ],
    scentoFamily: "Wood & Root",
    scentoSubfamily: "Sunlit Citrus",
    scentoUrl: "https://www.fragrantica.com/perfume/chanel/bleu-de-chanel-eau-de-parfum-25967.html",
    scentoVerified: false,
    pyramid: {
      top: ["Grapefruit", "Lemon", "Mint", "Pink Pepper"],
      heart: ["Ginger", "Nutmeg", "Jasmine", "Iso E Super"],
      base: ["Incense", "Amber", "Cedar", "Sandalwood", "Patchouli"],
    },
    longevity: "6–8 小時",
    longevityHours: [6, 8],
    imagery: "經典百搭柑橘琥珀木質調，上班、面試同約會零失手（示範香水，可隨時刪除）",
    remindsOf: "Fragrantica 4.43★ 經典萬用男香基準",
    seasons: ["spring", "autumn", "winter"],
    tempRangeC: [12, 28],
    occasions: ["campus", "interview", "cafe_date", "evening_date"],
    palettes: ["athletic_clean", "evening_black"],
    outfitFormula: "恤衫、針織、深色外套或 Smart Casual 全部百搭",
    sprayGuide: "2–3 噴（胸口 ＋ 頸兩側）",
    maxSprays: 3,
    gymPolicy: "post_only",
    wardPolicy: "interview",
    personalNotes: "示範收藏：可直接編輯餘量，或由底部刪除並加入你自己嘅香水。",
  },
  {
    id: "starter-another-13",
    brand: "Le Labo",
    name: "Another 13",
    concentration: "EDP",
    category: "full",
    bottleMl: 50,
    remainingMl: 42,
    fragranticaRef: 4.03,
    fragranticaId: "10131",
    imageUrl: "https://fimgs.net/mdimg/perfume/375x500.10131.jpg",
    accords: ["musky", "amber", "woody", "animalic", "fruity", "fresh"],
    pros: [
      "乾淨清冷偽體香天花板，唔打擾身邊人",
      "做疊噴萬用打底可以明顯拉長柑橘香留香",
      "極簡白 Tee 同日常上班上堂完全百搭",
    ],
    cons: [
      "部分人對龍涎香醚（Ambroxan/Iso E）容易嗅覺疲勞聞唔到自己",
      "專櫃定價偏貴，建議試上手實測顯香度",
    ],
    scentoFamily: "Skin Musk",
    scentoUrl: "https://www.fragrantica.com/perfume/le-labo/another-13-10131.html",
    scentoVerified: false,
    pyramid: {
      top: ["Pear", "Apple", "Citruses"],
      heart: ["Ambrette", "Amyl Salicylate", "Moss", "Jasmine"],
      base: ["Iso E Super", "Cetalox", "Ambrettolide", "Helvetolide"],
    },
    longevity: "7–9 小時",
    longevityHours: [7, 9],
    imagery: "清冷偽體香龍涎香醚＋潔淨雜誌紙張感，極度貼膚耐聞（示範香水，可隨時刪除）",
    remindsOf: "極簡貼膚偽體香代表，疊噴萬用打底",
    seasons: ["spring", "summer", "autumn", "winter"],
    tempRangeC: [10, 34],
    occasions: ["campus", "ward", "gym_pre", "gym_post", "interview", "sleep"],
    palettes: ["athletic_clean", "ivy_knit"],
    outfitFormula: "極簡白 Tee、衛衣、淺色恤衫或日常休閒裝",
    sprayGuide: "2 噴（鎖骨衫內 ＋ 手腕）",
    maxSprays: 2,
    gymPolicy: "pre_safe",
    wardPolicy: "briefing_safe",
    personalNotes: "示範收藏：可試喺「疊噴實驗室」用佢做萬用打底。",
  },
  {
    id: "starter-wood-sage",
    brand: "Jo Malone London",
    name: "Wood Sage & Sea Salt",
    concentration: "EDC",
    category: "full",
    bottleMl: 100,
    remainingMl: 75,
    fragranticaRef: 4.19,
    fragranticaId: "25529",
    imageUrl: "https://fimgs.net/mdimg/perfume/375x500.25529.jpg",
    accords: ["aromatic", "salty", "marine", "musky", "citrus", "herbal"],
    pros: [
      "香港濕熱夏天零負擔，微鹹海風極度舒服",
      "運動前後同貼膚場合都安全自然",
      "極易同木質或白麝香疊噴出層次",
    ],
    cons: [
      "古龍水濃度留香偏短（約 3–5 小時），外出需帶分裝補噴",
      "擴散柔和偏近身，鍾意高存在感會覺得太淡",
    ],
    scentoFamily: "Salt & Mineral",
    scentoUrl: "https://www.fragrantica.com/perfume/jo-malone-london/wood-sage-sea-salt-25529.html",
    scentoVerified: false,
    pyramid: {
      top: ["Ambrette Seeds"],
      heart: ["Sea Salt"],
      base: ["Sage", "Grapefruit", "Red Algae"],
    },
    longevity: "3–5 小時",
    longevityHours: [3, 5],
    imagery: "清爽海風鼠尾草與微鹹礦物感，香港濕熱天零負擔（示範香水，可隨時刪除）",
    remindsOf: "夏日高溫、運動前後同極簡日常清爽之選",
    seasons: ["spring", "summer"],
    tempRangeC: [20, 36],
    occasions: ["campus", "summer_casual", "gym_pre", "gym_post", "cafe_date"],
    palettes: ["athletic_clean", "workwear_earth"],
    outfitFormula: "寬鬆棉 Tee、丹寧、大地色工裝或亞麻恤衫",
    sprayGuide: "3–4 噴（鎖骨 ＋ 手腕 ＋ 衣領，可隨身補噴）",
    maxSprays: 4,
    gymPolicy: "pre_safe",
    wardPolicy: "briefing_safe",
    personalNotes: "示範收藏：夏天高溫首選，可試疊喺 Another 13 上面延長留香。",
  },
];
