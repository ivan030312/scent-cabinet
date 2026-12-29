import { INITIAL_LAYERING_RECIPES } from "../data/layering";
import { INITIAL_PERFUMES } from "../data/perfumes";
import type { LayeringRecipe, Perfume, WearLogEntry } from "../types";

export const STORAGE_KEY = "scent-cabinet-state-v1";
export const PUBLIC_STORAGE_KEY = "scent-cabinet-public-v1";

export function detectPublicMode(): boolean {
  if (typeof window === "undefined") return false;
  const params = new URLSearchParams(window.location.search);
  const mode = (params.get("mode") ?? "").toLowerCase();
  return mode === "public" || mode === "blank" || mode === "guest";
}

export function getPublicShareUrl(): string {
  if (typeof window === "undefined") {
    return "https://ivan030312.github.io/scent-cabinet/?mode=public";
  }
  const url = new URL(window.location.href);
  url.search = "?mode=public";
  url.hash = "";
  return url.toString();
}

export interface PersistedState {
  version: 1;
  perfumes: Perfume[];
  customRecipes: LayeringRecipe[];
  wearLogs: WearLogEntry[];
  japanChecklist: Record<string, boolean>;
  includePlanned: boolean;
  theme: "light" | "dark";
}

export function getDefaultState(isPublic = false): PersistedState {
  const prefersDark =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-color-scheme: dark)").matches;
  return {
    version: 1,
    perfumes: isPublic ? [] : INITIAL_PERFUMES,
    customRecipes: [],
    wearLogs: [],
    japanChecklist: {},
    includePlanned: true,
    theme: prefersDark ? "dark" : "light",
  };
}

const INITIAL_MAP = new Map(INITIAL_PERFUMES.map((p) => [p.id, p]));

function hydratePerfumeMetadata(p: Perfume): Perfume {
  const seed = INITIAL_MAP.get(p.id);
  const urlId = p.scentoUrl?.match(/-(\d+)\.html(?:\?.*)?$/i)?.[1];
  const fragranticaId = p.fragranticaId ?? seed?.fragranticaId ?? urlId;
  const imageUrl =
    p.imageUrl ??
    seed?.imageUrl ??
    (fragranticaId
      ? `https://fimgs.net/mdimg/perfume/375x500.${fragranticaId}.jpg`
      : undefined);

  return {
    ...p,
    fragranticaId,
    imageUrl,
    accords: p.accords && p.accords.length > 0 ? p.accords : seed?.accords,
    pros: p.pros && p.pros.length > 0 ? p.pros : seed?.pros,
    cons: p.cons && p.cons.length > 0 ? p.cons : seed?.cons,
  };
}

export function loadState(isPublic = false): PersistedState {
  const fallback = getDefaultState(isPublic);
  if (typeof window === "undefined") return fallback;
  const key = isPublic ? PUBLIC_STORAGE_KEY : STORAGE_KEY;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    if (!parsed || !Array.isArray(parsed.perfumes)) {
      return fallback;
    }
    if (!isPublic && parsed.perfumes.length === 0) {
      return fallback;
    }
    return {
      version: 1,
      perfumes: parsed.perfumes.map(hydratePerfumeMetadata),
      customRecipes: Array.isArray(parsed.customRecipes) ? parsed.customRecipes : [],
      wearLogs: Array.isArray(parsed.wearLogs) ? parsed.wearLogs : [],
      japanChecklist:
        parsed.japanChecklist && typeof parsed.japanChecklist === "object"
          ? parsed.japanChecklist
          : {},
      includePlanned:
        typeof parsed.includePlanned === "boolean" ? parsed.includePlanned : true,
      theme: parsed.theme === "dark" || parsed.theme === "light" ? parsed.theme : fallback.theme,
    };
  } catch {
    return fallback;
  }
}

export function saveState(state: PersistedState, isPublic = false): boolean {
  if (typeof window === "undefined") return false;
  const key = isPublic ? PUBLIC_STORAGE_KEY : STORAGE_KEY;
  try {
    window.localStorage.setItem(key, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function exportAsMarkdown(perfumes: Perfume[]): string {
  const full = perfumes.filter((p) => p.category === "full");
  const planned = perfumes.filter((p) => p.category === "planned");
  const decants = perfumes.filter((p) => p.category === "decant");
  const today = new Date().toISOString().slice(0, 10);

  const formatRow = (p: Perfume, i: number) =>
    `| ${i + 1} | **${p.brand} – ${p.name}** | ${p.bottleMl}ml ${p.concentration} (餘 ~${p.remainingMl}ml) | ${p.fragranticaRef ? `~${p.fragranticaRef.toFixed(2)}★` : p.originNote ?? "—"} | ${[...p.pyramid.top, ...p.pyramid.heart, ...p.pyramid.base].join(", ")} | ${p.longevity} |`;

  return [
    `# 香櫃清單同步備份 (${today})`,
    "",
    `總計：${perfumes.length} 支（正裝 ${full.length}｜預定 ${planned.length}｜分裝 ${decants.length}）`,
    "",
    "## 正裝 / 隨身正裝",
    "| # | 香水 | 容量 / 餘量 | 參考分 | 香調 | 留香 |",
    "| :- | :--- | :--- | :---: | :--- | :--- |",
    ...full.map(formatRow),
    "",
    "## 預定入手",
    "| # | 香水 | 容量 / 餘量 | 參考分 | 香調 | 留香 |",
    "| :- | :--- | :--- | :---: | :--- | :--- |",
    ...planned.map(formatRow),
    "",
    "## 分裝 Decants",
    "| # | 香水 | 容量 / 餘量 | 參考分 | 香調 | 留香 |",
    "| :- | :--- | :--- | :---: | :--- | :--- |",
    ...decants.map(formatRow),
  ].join("\n");
}

export function getAllRecipes(
  customRecipes: LayeringRecipe[],
  isPublic = false
): LayeringRecipe[] {
  return isPublic ? [...customRecipes] : [...INITIAL_LAYERING_RECIPES, ...customRecipes];
}
