import { INITIAL_LAYERING_RECIPES } from "../data/layering";
import { INITIAL_PERFUMES } from "../data/perfumes";
import type { LayeringRecipe, Perfume, WearLogEntry } from "../types";

export const STORAGE_KEY = "scent-cabinet-state-v1";

export interface PersistedState {
  version: 1;
  perfumes: Perfume[];
  customRecipes: LayeringRecipe[];
  wearLogs: WearLogEntry[];
  japanChecklist: Record<string, boolean>;
  includePlanned: boolean;
  theme: "light" | "dark";
}

export function getDefaultState(): PersistedState {
  const prefersDark =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-color-scheme: dark)").matches;
  return {
    version: 1,
    perfumes: INITIAL_PERFUMES,
    customRecipes: [],
    wearLogs: [],
    japanChecklist: {},
    includePlanned: true,
    theme: prefersDark ? "dark" : "light",
  };
}

export function loadState(): PersistedState {
  const fallback = getDefaultState();
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    if (!parsed || !Array.isArray(parsed.perfumes) || parsed.perfumes.length === 0) {
      return fallback;
    }
    return {
      version: 1,
      perfumes: parsed.perfumes,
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

export function saveState(state: PersistedState): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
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

export function getAllRecipes(customRecipes: LayeringRecipe[]): LayeringRecipe[] {
  return [...INITIAL_LAYERING_RECIPES, ...customRecipes];
}
