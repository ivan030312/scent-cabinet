import { SATURATED_ZONES, WARDROBE_GAPS } from "../data/perfumes";
import type { Perfume, WeatherState } from "../types";

const SCENTO_BASE = "https://www.scento.com/api/perfume/v1";

export interface ScentoSearchMatch {
  id: string;
  kind: string;
  name: string;
  house?: string;
  family?: string;
  page?: string;
}

export interface ScentoPortrait {
  slug: string;
  name: string;
  house: string;
  year?: number;
  concentration?: string;
  family: string;
  subfamily?: string;
  lede: string;
  character?: string;
  characterWords?: string[];
  isLinear: boolean;
  pyramid: {
    top: string[];
    heart: string[];
    base: string[];
  };
  flatNotes: string[];
  seasons?: string[];
  hours?: string[];
  scentoUrl?: string;
  cite: string;
}

export interface ScentoContrast {
  lede: string;
  axes: Array<{ axis: string; values: string[] }>;
  cite: string;
}

export interface OverlapMatch {
  perfume: Perfume;
  similarityPct: number;
  sharedNotes: string[];
  sameFamily: boolean;
}

export interface CandidateAudit {
  topMatches: OverlapMatch[];
  maxSimilarityPct: number;
  fillsGaps: { id: string; title: string; reason: string }[];
  hitsSaturatedZone: string | null;
  verdict: "gap_filler" | "moderate_overlap" | "high_overlap";
  verdictLabel: string;
  verdictSummary: string;
}

function extractSlugFromPage(page?: string): string | null {
  if (!page) return null;
  const match = page.match(/\/perfumes\/([^/?#]+)/);
  return match ? match[1] : null;
}

export async function searchScentoPerfumes(
  query: string
): Promise<{ matches: ScentoSearchMatch[]; lede: string; cite: string }> {
  const trimmed = query.trim();
  if (!trimmed) return { matches: [], lede: "", cite: "" };

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 12000);
  try {
    const url = new URL(`${SCENTO_BASE}/search`);
    url.searchParams.set("q", trimmed);
    url.searchParams.set("kind", "perfume");
    const res = await fetch(url.toString(), { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`Scento 回應錯誤（HTTP ${res.status}）`);
    }
    const data = await res.json();
    const rawMatches: Array<Record<string, unknown>> =
      data?.detail?.matches ?? [];
    const matches: ScentoSearchMatch[] = rawMatches.map((m) => {
      const page = typeof m.page === "string" ? m.page : undefined;
      const name = String(m.name ?? "");
      const house = typeof m.house === "string" ? m.house : undefined;
      // Prefer explicit slug from /perfumes/<slug>; otherwise combine name + house to avoid collisions
      const slugFromPage = extractSlugFromPage(page);
      const id =
        (typeof m.id === "string" && m.id) ||
        (typeof m.slug === "string" && m.slug) ||
        slugFromPage ||
        (house ? `${name} ${house}` : name);
      return {
        id,
        kind: String(m.kind ?? "perfume"),
        name,
        house,
        family: typeof m.family === "string" ? m.family : undefined,
        page,
      };
    });
    return {
      matches,
      lede: String(data?.lede ?? ""),
      cite: String(data?.cite ?? "Scento Perfume API, scento.com"),
    };
  } finally {
    window.clearTimeout(timer);
  }
}

export async function fetchScentoPortrait(slugOrName: string): Promise<ScentoPortrait> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(
      `${SCENTO_BASE}/perfumes/${encodeURIComponent(slugOrName)}`,
      { signal: controller.signal }
    );
    if (!res.ok) {
      throw new Error(`未能讀取該香水檔案（HTTP ${res.status}）`);
    }
    const data = await res.json();
    const d = data?.detail ?? {};
    const hasPyramid =
      d.pyramid &&
      ((Array.isArray(d.pyramid.top) && d.pyramid.top.length > 0) ||
        (Array.isArray(d.pyramid.heart) && d.pyramid.heart.length > 0) ||
        (Array.isArray(d.pyramid.base) && d.pyramid.base.length > 0));

    const flatList: string[] = Array.isArray(d.notes) ? d.notes.filter(Boolean) : [];
    const pyramid = hasPyramid
      ? {
          top: Array.isArray(d.pyramid.top) ? d.pyramid.top : [],
          heart: Array.isArray(d.pyramid.heart) ? d.pyramid.heart : [],
          base: Array.isArray(d.pyramid.base) ? d.pyramid.base : [],
        }
      : {
          top: [],
          heart: flatList,
          base: [],
        };
    const flatNotes = Array.from(
      new Set([...pyramid.top, ...pyramid.heart, ...pyramid.base, ...flatList].filter(Boolean))
    );
    return {
      slug: slugOrName,
      name: String(d.name ?? slugOrName),
      house: String(d.house ?? ""),
      year: typeof d.year === "number" ? d.year : undefined,
      concentration:
        typeof d.concentration === "string" ? d.concentration : undefined,
      family: String(d.family ?? "Unknown"),
      subfamily: typeof d.subfamily === "string" ? d.subfamily : undefined,
      lede: String(data?.lede ?? ""),
      character: typeof d.character === "string" ? d.character : undefined,
      characterWords: Array.isArray(d.character_words)
        ? d.character_words
        : undefined,
      isLinear: !hasPyramid && flatNotes.length > 0,
      pyramid,
      flatNotes,
      seasons: Array.isArray(d.wears?.seasons) ? d.wears.seasons : undefined,
      hours: Array.isArray(d.wears?.hours) ? d.wears.hours : undefined,
      scentoUrl:
        typeof data?.scento_page?.url === "string"
          ? data.scento_page.url
          : undefined,
      cite: String(data?.cite ?? "Scento Perfume API, scento.com"),
    };
  } finally {
    window.clearTimeout(timer);
  }
}

export async function fetchScentoContrast(
  perfumeA: string,
  perfumeB: string
): Promise<ScentoContrast | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 12000);
  try {
    const url = new URL(`${SCENTO_BASE}/contrast`);
    url.searchParams.set("perfumes", `${perfumeA},${perfumeB}`);
    const res = await fetch(url.toString(), { signal: controller.signal });
    if (!res.ok) return null;
    const data = await res.json();
    const axes: Array<{ axis: string; values: string[] }> = Array.isArray(
      data?.detail?.axes
    )
      ? data.detail.axes
      : [];
    return {
      lede: String(data?.lede ?? ""),
      axes,
      cite: String(data?.cite ?? "Scento Perfume API, scento.com"),
    };
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

function normalizeNoteToken(note: string): string {
  const lower = note.toLowerCase().trim();
  if (lower.includes("bergamot")) return "bergamot";
  if (lower.includes("mandarin")) return "mandarin";
  if (lower.includes("orange blossom")) return "orange blossom";
  if (lower.includes("bitter orange") || lower.includes("sicilian orange") || lower === "orange")
    return "orange";
  if (lower.includes("lemon") || lower.includes("citron")) return "lemon/citron";
  if (lower.includes("neroli")) return "neroli";
  if (lower.includes("tea") || lower.includes("oolong") || lower.includes("maté"))
    return "tea";
  if (lower.includes("rose") && !lower.includes("rosemary") && !lower.includes("rosewood"))
    return "rose";
  if (lower.includes("musk")) return "musk";
  if (lower.includes("cedar")) return "cedarwood";
  if (lower.includes("sandalwood")) return "sandalwood";
  if (lower.includes("vanilla")) return "vanilla";
  if (lower.includes("tonka")) return "tonka bean";
  if (lower.includes("amberwood") || lower.includes("ambroxan") || lower.includes("ambergris"))
    return "amber/ambroxan";
  if (lower.includes("amber")) return "amber";
  if (lower.includes("mint") || lower.includes("peppermint")) return "mint";
  if (lower.includes("fig")) return "fig";
  if (lower.includes("osmanthus")) return "osmanthus";
  if (lower.includes("patchouli")) return "patchouli";
  if (lower.includes("oud")) return "oud";
  if (lower.includes("vetiver")) return "vetiver";
  if (lower.includes("pepper")) return "pepper";
  if (lower.includes("jasmine")) return "jasmine";
  if (lower.includes("ginger")) return "ginger";
  if (lower.includes("lavender")) return "lavender";
  if (lower.includes("sage")) return "sage";
  if (lower.includes("moss") || lower.includes("oakmoss")) return "moss";
  if (lower.includes("cardamom")) return "cardamom";
  if (lower.includes("benzoin")) return "benzoin";
  return lower;
}

export function analyzeCandidateOverlap(
  candidate: {
    name: string;
    family?: string;
    notes: string[];
    seasons?: string[];
  },
  collection: Perfume[],
  includePlanned: boolean,
  isPublic = false
): CandidateAudit {
  const pool = collection.filter((p) => includePlanned || p.category !== "planned");
  const candTokens = new Set(candidate.notes.map(normalizeNoteToken));
  const rawLowerNotes = candidate.notes.map((n) => n.toLowerCase());

  if (pool.length === 0) {
    return {
      topMatches: [],
      maxSimilarityPct: 0,
      fillsGaps: [],
      hitsSaturatedZone: null,
      verdict: "gap_filler",
      verdictLabel: "未有現存收藏可比對 · 可直接加入香櫃",
      verdictSummary:
        "你嘅香櫃暫時未加入任何香水，你可以先睇左邊 Fragrantica 評分同三調，或者直接撳「加入我的香櫃」開始建立收藏。",
    };
  }

  const overlaps: OverlapMatch[] = pool.map((p) => {
    const ownedNotes = [...p.pyramid.top, ...p.pyramid.heart, ...p.pyramid.base];
    const ownedTokens = new Set(ownedNotes.map(normalizeNoteToken));

    const sharedTokens: string[] = [];
    candTokens.forEach((tok) => {
      if (ownedTokens.has(tok)) sharedTokens.push(tok);
    });

    const unionSize = new Set([...candTokens, ...ownedTokens]).size || 1;
    const jaccard = sharedTokens.length / unionSize;
    const sameFamily =
      !!candidate.family &&
      (p.scentoFamily.toLowerCase() === candidate.family.toLowerCase() ||
        p.scentoSubfamily?.toLowerCase() === candidate.family.toLowerCase());

    const rawScore = Math.round(
      Math.min(98, jaccard * 100 * 1.35 + (sameFamily ? 18 : 0))
    );

    return {
      perfume: p,
      similarityPct: rawScore,
      sharedNotes: sharedTokens,
      sameFamily,
    };
  });

  overlaps.sort((a, b) => b.similarityPct - a.similarityPct);
  const topMatches = overlaps.slice(0, 3);
  const maxSimilarityPct = topMatches[0]?.similarityPct ?? 0;

  const fillsGaps: { id: string; title: string; reason: string }[] = [];
  const hasSweetKeywords = rawLowerNotes.some((n) =>
    ["vanilla", "tonka", "caramel", "sugar", "praline", "honey", "benzoin"].some((k) =>
      n.includes(k)
    )
  );

  let hitsSaturatedZone: string | null = null;

  if (!isPublic) {
    for (const gap of WARDROBE_GAPS) {
      const matchedKw = gap.keywords.filter((kw) =>
        rawLowerNotes.some((n) => n.includes(kw))
      );
      const familyHit =
        !!candidate.family &&
        gap.families.some((f) => f.toLowerCase() === candidate.family?.toLowerCase());

      if (gap.id === "gap-pure-woods") {
        if ((matchedKw.length >= 2 || (familyHit && matchedKw.length >= 1)) && !hasSweetKeywords) {
          fillsGaps.push({
            id: gap.id,
            title: gap.title,
            reason: `具備純木質／根莖結構（${matchedKw.slice(0, 3).join(", ")}）且無明顯甜味基調，精準補齊純木空缺。`,
          });
        }
      } else if (gap.id === "gap-aw-niche") {
        const isColdSeason =
          !candidate.seasons ||
          candidate.seasons.includes("winter") ||
          candidate.seasons.includes("autumn");
        if (isColdSeason && (matchedKw.length >= 2 || familyHit)) {
          fillsGaps.push({
            id: gap.id,
            title: gap.title,
            reason: `屬秋冬暖調結構（${matchedKw.slice(0, 3).join(", ") || candidate.family}），有助平衡你偏春夏嘅香櫃比例。`,
          });
        }
      }
    }

    for (const zone of SATURATED_ZONES) {
      const matchedKw = zone.keywords.filter((kw) =>
        rawLowerNotes.some((n) => n.includes(kw))
      );
      const familyHit =
        !!candidate.family &&
        zone.families.some((f) => f.toLowerCase() === candidate.family?.toLowerCase());
      if (matchedKw.length >= 2 || (familyHit && matchedKw.length >= 1)) {
        hitsSaturatedZone = zone.title;
        break;
      }
    }
  } else if (candidate.family) {
    // Public mode: dynamically check if this family is missing from the user's own cabinet
    const hasFamily = pool.some(
      (p) => p.scentoFamily.toLowerCase() === candidate.family?.toLowerCase()
    );
    if (!hasFamily && maxSimilarityPct < 45) {
      fillsGaps.push({
        id: "public-new-family",
        title: `新香調家族：${candidate.family}`,
        reason: `你現有 ${pool.length} 支香水中暫時未有「${candidate.family}」類別，能明顯拉闊香櫃風格。`,
      });
    }
  }

  let verdict: CandidateAudit["verdict"] = "moderate_overlap";
  let verdictLabel = "中度重疊 · 建議先試分裝";
  let verdictSummary =
    "同現有收藏有部分共通香料，唔算完全重複，建議先去專櫃或試 2ml 分裝比較上手表現。";

  if (maxSimilarityPct >= 62 || (hitsSaturatedZone && fillsGaps.length === 0 && maxSimilarityPct >= 45)) {
    verdict = "high_overlap";
    verdictLabel = "高度撞味 · 建議忍手";
    verdictSummary = `同你現有嘅 ${topMatches[0]?.perfume.brand} ${topMatches[0]?.perfume.name} 重疊度偏高（約 ${maxSimilarityPct}%）${hitsSaturatedZone ? `，加上落入「${hitsSaturatedZone}」` : ""}，除非真愛取代，唔使為折扣衝動入手。`;
  } else if ((fillsGaps.length > 0 && maxSimilarityPct < 58) || (isPublic && maxSimilarityPct < 35)) {
    verdict = "gap_filler";
    verdictLabel = "精準補位 · 值得專櫃試香";
    verdictSummary = fillsGaps[0]
      ? `同你現有 ${pool.length} 支重疊度較低（最高 ${maxSimilarityPct}%），而且成功補位「${fillsGaps[0].title}」，有實質擴充價值。`
      : `同你現有 ${pool.length} 支重疊度極低（最高 ${maxSimilarityPct}%），風格獨立，值得專櫃試噴。`;
  }

  return {
    topMatches,
    maxSimilarityPct,
    fillsGaps,
    hitsSaturatedZone,
    verdict,
    verdictLabel,
    verdictSummary,
  };
}

export async function fetchHkoWeather(): Promise<WeatherState> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(
      "https://data.weather.gov.hk/weatherAPI/opendata/weather.php?dataType=rhrread&lang=tc",
      { signal: controller.signal }
    );
    if (!res.ok) {
      throw new Error(`天文台 API 暫時未能連線（HTTP ${res.status}）`);
    }
    const data = await res.json();
    const temps: Array<{ place: string; value: number }> =
      data?.temperature?.data ?? [];
    const hkoReading =
      temps.find((t) => t.place === "香港天文台") ?? temps[0];
    const humidityReading = data?.humidity?.data?.[0];
    const warnings: string[] = Array.isArray(data?.warningMessage)
      ? data.warningMessage
      : [];

    if (!hkoReading || typeof hkoReading.value !== "number") {
      throw new Error("天文台資料格式未包含氣溫讀數");
    }

    return {
      tempC: Math.round(hkoReading.value),
      humidity:
        typeof humidityReading?.value === "number"
          ? Math.round(humidityReading.value)
          : 70,
      district: hkoReading.place || "香港天文台",
      source: "hko_live",
      updatedAt:
        typeof data?.updateTime === "string"
          ? data.updateTime.slice(11, 16)
          : undefined,
      warning: warnings[0],
    };
  } finally {
    window.clearTimeout(timer);
  }
}
