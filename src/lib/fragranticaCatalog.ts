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
  fragranticaUrl?: string;
  searchNorm: string;
  nameNorm: string;
}

export interface UnifiedPortrait extends ScentoPortrait {
  sourceKind: "fragrantica" | "scento" | "manual";
  fragranticaRating?: number;
  fragranticaVotes?: number;
  fragranticaUrl?: string;
  accords?: string[];
}

const FRAGRANTICA_PREFIX = "https://www.fragrantica.com/perfume/";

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
