import type {
  LayeringRecipe,
  OccasionId,
  OutfitPalette,
  Perfume,
  Season,
  WeatherState,
} from "../types";

export interface ScoredPerfume {
  perfume: Perfume;
  score: number;
  reasons: string[];
  sprayAdvice: string;
}

export interface RecommendationResult {
  topPick: ScoredPerfume | null;
  alternative: ScoredPerfume | null;
  matchingRecipe: LayeringRecipe | null;
  ranked: ScoredPerfume[];
  excludedCount: number;
  excludedLabels: string[];
  weatherTip: string;
}

export function inferSeasonFromTemp(tempC: number): Season {
  if (tempC <= 16) return "winter";
  if (tempC <= 22) return "autumn";
  if (tempC <= 26) return "spring";
  return "summer";
}

export function getWeatherTip(weather: WeatherState, isPublic = false): string {
  const { tempC, humidity } = weather;
  if (tempC <= 15 && humidity <= 58) {
    return `今日得 ${tempC}°C 兼較乾燥（濕度 ${humidity}%）：皮膚吸香會快啲，噴前可先喺頸側／手腕薄搽無味潤膚膏再噴，煙燻茶香同木質香草層次會特別突出。`;
  }
  if (tempC >= 28 && humidity >= 75) {
    return isPublic
      ? `濕熱天氣（${tempC}°C · 濕度 ${humidity}%）：高濕會放大甜度同擴散力，濃香或 Extrait 保持 2–3 噴上限，避開厚重雲呢拿／烏木。`
      : `香港濕熱天（${tempC}°C · 濕度 ${humidity}%）：高濕會放大甜度同擴散力，Extrait（如 Wūlóng Chá）保持 2–3 噴上限，避開厚重雲呢拿／烏木。`;
  }
  if (tempC >= 26) {
    return isPublic
      ? `${tempC}°C 偏熱天氣：柑橘、薄荷、茶香、海洋同白恤衫皂感最透氣耐聞；如噴清爽古龍水可隨身攜帶補噴或疊喺貼膚麝香上面。`
      : `${tempC}°C 偏熱天氣：柑橘、薄荷、茶香同白恤衫皂感最透氣耐聞；如噴 Afternoon Swim 等短留香柑橘，可疊喺 Imagination 上面拉長留香。`;
  }
  if (tempC <= 17) {
    return isPublic
      ? `${tempC}°C 微寒天氣：正係木質、琥珀、茶香、辛香同暖甜秋冬香水嘅黃金發揮溫度。`
      : `${tempC}°C 微寒天氣：正係你櫃入面 Néroli Outrenoir、Gentle Night、Moustache 同分裝冬香嘅黃金發揮溫度。`;
  }
  return isPublic
    ? `${tempC}°C（濕度 ${humidity}%）舒適溫度：茶香、花果、木質同柑橘全部可以輕鬆駕馭。`
    : `${tempC}°C（濕度 ${humidity}%）香港舒適溫度：茶香、花果、木質同桂花疊噴全部可以輕鬆駕馭。`;
}

export function recommendScents(params: {
  perfumes: Perfume[];
  recipes: LayeringRecipe[];
  occasion: OccasionId;
  palette: OutfitPalette;
  weather: WeatherState;
  includePlanned: boolean;
  isPublic?: boolean;
}): RecommendationResult {
  const { perfumes, recipes, occasion, palette, weather, includePlanned, isPublic = false } = params;
  const season = inferSeasonFromTemp(weather.tempC);

  const activePool = perfumes.filter((p) => {
    if (!includePlanned && p.category === "planned") return false;
    return p.remainingMl > 0;
  });

  const excludedLabels: string[] = [];
  const eligible: Perfume[] = [];

  for (const p of activePool) {
    if (occasion === "ward") {
      if (p.wardPolicy === "briefing_safe") {
        eligible.push(p);
      } else {
        excludedLabels.push(`${p.brand} ${p.name}`);
      }
      continue;
    }

    if (occasion === "gym_pre") {
      if (p.gymPolicy === "pre_safe") {
        eligible.push(p);
      } else {
        excludedLabels.push(`${p.brand} ${p.name}`);
      }
      continue;
    }

    if (occasion === "interview") {
      if (
        p.wardPolicy === "interview" ||
        p.wardPolicy === "briefing_safe" ||
        p.id === "neroli-outrenoir" ||
        p.id === "gentle-night" ||
        p.id === "ahsee" ||
        (isPublic &&
          ["Sunlit Citrus", "Skin Musk", "Green Leaf", "Wood & Root", "Salt & Mineral"].includes(
            p.scentoFamily
          ))
      ) {
        eligible.push(p);
      } else {
        excludedLabels.push(`${p.brand} ${p.name}`);
      }
      continue;
    }

    // Hard weather safety: avoid dense winter bombs in extreme HK heat (>=28°C)
    if (
      weather.tempC >= 28 &&
      (p.id === "oud-satin-mood" ||
        p.id === "eros-flame" ||
        p.id === "patchouli-paris" ||
        p.id === "moustache-edp" ||
        (isPublic && ["Oud Court", "Smoke & Leather"].includes(p.scentoFamily)))
    ) {
      excludedLabels.push(`${p.brand} ${p.name}`);
      continue;
    }

    eligible.push(p);
  }

  const scored: ScoredPerfume[] = eligible.map((p) => {
    let score = 0;
    const reasons: string[] = [];

    // 1. Occasion match
    if (p.occasions.includes(occasion)) {
      score += 42;
      reasons.push("場合完全對口");
    } else {
      score += 6;
    }

    // 2. Temperature & season fit
    const [minT, maxT] = p.tempRangeC;
    if (weather.tempC >= minT && weather.tempC <= maxT) {
      score += 28;
      reasons.push(`適合 ${weather.tempC}°C 氣溫`);
    } else {
      const dist = weather.tempC < minT ? minT - weather.tempC : weather.tempC - maxT;
      score += Math.max(0, 18 - dist * 3);
    }

    if (p.seasons.includes(season)) {
      score += 10;
    }

    // 3. Humidity adjustment
    if (weather.humidity >= 75) {
      if (
        ["Sunlit Citrus", "Green Leaf", "Salt & Mineral", "Skin Musk"].includes(
          p.scentoFamily
        )
      ) {
        score += 10;
        reasons.push("高濕依然清爽");
      } else if (["Velvet Sweet", "Amber & Resin"].includes(p.scentoFamily)) {
        score -= 10;
      }
    } else if (weather.tempC <= 18 && weather.humidity <= 65) {
      if (
        p.id === "neroli-outrenoir" ||
        p.id === "gentle-night" ||
        p.id === "moustache-edp" ||
        p.id === "oud-satin-mood"
      ) {
        score += 12;
        reasons.push("乾涼天氣層次最靚");
      }
    }

    // 4. Outfit palette fit
    if (p.palettes.includes(palette)) {
      score += 18;
      reasons.push("同今日穿搭色系呼應");
    }

    // 5. Practical bonus: prefer owned full bottles slightly over tiny 2–5ml decants for everyday wear
    if (p.category === "full" && occasion !== "grad_din") {
      score += 5;
    }
    if (occasion === "grad_din" && p.id === "oud-satin-mood") {
      score += 24;
      reasons.push("Grad Din 壓場王牌");
    }
    if (occasion === "interview" && (p.id === "parisian-shirt" || p.id === "bvlgari-pour-homme" || p.id === "lv-imagination")) {
      score += 14;
      reasons.push("零侵略性專業潔淨感");
    }
    if (occasion === "ward" && p.id === "aux-paradis-savon") {
      score += 12;
      reasons.push("最輕柔貼膚皂香");
    }
    if (occasion === "gym_pre" && (p.id === "you-or-someone-like-you" || p.id === "neroli-portofino")) {
      score += 10;
    }
    if (occasion === "sleep" && (p.id === "gentle-night" || p.id === "aux-paradis-savon")) {
      score += 18;
      reasons.push("放工減壓侍寢首選");
    }

    let sprayAdvice = p.sprayGuide;
    if (occasion === "ward") {
      sprayAdvice = isPublic
        ? "敏感場合建議免噴；如必要只限 1–2 噴於鎖骨衫內保持貼膚"
        : "只限非病人簡報／收工搭車：1–2 噴於鎖骨衫內（病人接觸時段免噴）";
    } else if (occasion === "interview") {
      sprayAdvice = "面試上限 1–2 噴（鎖骨衫內，保留克制潔淨距離）";
    } else if (occasion === "gym_pre") {
      sprayAdvice = "上限 2 噴（胸口衫內，出汗時維持空氣感）";
    }

    return {
      perfume: p,
      score,
      reasons: reasons.slice(0, 3),
      sprayAdvice,
    };
  });

  scored.sort((a, b) => b.score - a.score);

  const topPick = scored[0] ?? null;
  const alternative =
    scored.find(
      (item, idx) =>
        idx > 0 &&
        (!topPick ||
          item.perfume.scentoFamily !== topPick.perfume.scentoFamily ||
          idx === 1)
    ) ??
    scored[1] ??
    null;

  // Match best layering recipe (skip for ward or pre-gym)
  let matchingRecipe: LayeringRecipe | null = null;
  if (occasion !== "ward" && occasion !== "gym_pre") {
    const activeIds = new Set(activePool.map((p) => p.id));
    const candidateRecipes = recipes.filter(
      (r) =>
        activeIds.has(r.baseId) &&
        activeIds.has(r.topId) &&
        (includePlanned || !r.planned)
    );
    const rankedRecipes = candidateRecipes
      .map((r) => {
        let s = 0;
        if (r.occasions.includes(occasion)) s += 35;
        if (weather.tempC >= r.tempRangeC[0] && weather.tempC <= r.tempRangeC[1]) {
          s += 25;
        }
        if (r.seasons.includes(season)) s += 10;
        if (
          topPick &&
          (r.baseId === topPick.perfume.id || r.topId === topPick.perfume.id)
        ) {
          s += 12;
        }
        return { r, s };
      })
      .sort((a, b) => b.s - a.s);

    if (rankedRecipes[0] && rankedRecipes[0].s >= 30) {
      matchingRecipe = rankedRecipes[0].r;
    }
  }

  return {
    topPick,
    alternative,
    matchingRecipe,
    ranked: scored,
    excludedCount: excludedLabels.length,
    excludedLabels,
    weatherTip: getWeatherTip(weather, isPublic),
  };
}
