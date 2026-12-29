import { useCallback, useEffect, useState } from "react";
import {
  Archive,
  Compass,
  Database,
  Layers,
  Moon,
  SearchCheck,
  Sun,
} from "lucide-react";
import { BackupModal } from "./components/BackupModal";
import { CabinetDirectory } from "./components/CabinetDirectory";
import { LayeringLab } from "./components/LayeringLab";
import { OverlapScanner } from "./components/OverlapScanner";
import { TodayPicker } from "./components/TodayPicker";
import { fetchHkoWeather } from "./lib/scentoClient";
import {
  detectPublicMode,
  getAllRecipes,
  getDefaultState,
  loadState,
  saveState,
  type PersistedState,
} from "./lib/storage";
import type {
  LayeringRecipe,
  OccasionId,
  OutfitPalette,
  Perfume,
  WearLogEntry,
  WeatherState,
} from "./types";

type ActiveTab = "today" | "cabinet" | "layering" | "scanner";

interface UndoRecord {
  logId: string;
  label: string;
  restoreMl: Array<{ id: string; prevMl: number }>;
}

const NAV_ITEMS: Array<{
  id: ActiveTab;
  label: string;
  icon: typeof Compass;
}> = [
  { id: "today", label: "今日揀香", icon: Compass },
  { id: "cabinet", label: "24 支香櫃", icon: Archive },
  { id: "layering", label: "疊噴實驗室", icon: Layers },
  { id: "scanner", label: "買前防撞味", icon: SearchCheck },
];

export function App() {
  const [isPublic] = useState<boolean>(() => detectPublicMode());
  const [state, setState] = useState<PersistedState>(() => loadState(isPublic));
  const [activeTab, setActiveTab] = useState<ActiveTab>("today");

  // Selection state carried cleanly across views
  const [selectedPerfumeId, setSelectedPerfumeId] = useState<string | null>(
    () => state.perfumes[0]?.id ?? null
  );
  const [highlightedRecipeId, setHighlightedRecipeId] = useState<string | null>(
    null
  );
  const [occasion, setOccasion] = useState<OccasionId>("campus");
  const [palette, setPalette] = useState<OutfitPalette>("athletic_clean");
  const [showBackup, setShowBackup] = useState(false);
  const [lastUndo, setLastUndo] = useState<UndoRecord | null>(null);

  // Live Hong Kong Observatory weather state (with sensible Dec winter default until fetched)
  const [weather, setWeather] = useState<WeatherState>({
    tempC: 18,
    humidity: 62,
    district: "香港（預設）",
    source: "preset",
  });
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  // Persist to localStorage & apply theme
  useEffect(() => {
    saveState(state, isPublic);
    document.documentElement.dataset.theme = state.theme;
  }, [state, isPublic]);

  const refreshWeather = useCallback(async () => {
    setWeatherLoading(true);
    setWeatherError(null);
    try {
      const live = await fetchHkoWeather();
      setWeather(live);
    } catch (err) {
      setWeatherError(
        err instanceof Error ? err.message : "未能讀取天文台即時氣溫"
      );
    } finally {
      setWeatherLoading(false);
    }
  }, []);

  // Attempt live HKO fetch once on mount (gracefully keeps preset if offline/blocked)
  useEffect(() => {
    let cancelled = false;
    fetchHkoWeather()
      .then((live) => {
        if (!cancelled) setWeather(live);
      })
      .catch(() => {
        // Silent fallback on initial mount; user can click Refresh anytime
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const allRecipes = getAllRecipes(state.customRecipes, isPublic);

  function handleLoadStarters(starters: Perfume[]) {
    setState((prev) => ({
      ...prev,
      perfumes: prev.perfumes.length === 0 ? starters : [...starters, ...prev.perfumes],
    }));
    if (starters[0]) setSelectedPerfumeId(starters[0].id);
  }

  function handleUpdatePerfume(id: string, patch: Partial<Perfume>) {
    setState((prev) => ({
      ...prev,
      perfumes: prev.perfumes.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  }

  function handleAddPerfume(perfume: Perfume) {
    setState((prev) => ({
      ...prev,
      perfumes: [perfume, ...prev.perfumes],
    }));
  }

  function handleDeletePerfume(id: string) {
    setState((prev) => {
      const remaining = prev.perfumes.filter((p) => p.id !== id);
      return { ...prev, perfumes: remaining };
    });
    if (selectedPerfumeId === id) {
      setSelectedPerfumeId(null);
    }
  }

  function handleLogWear(perfume: Perfume, occ: OccasionId, sprays = 3) {
    const mlUsed = Math.round(sprays * 0.1 * 10) / 10;
    const prevMl = perfume.remainingMl;
    const nextMl = Math.max(0, Math.round((prevMl - mlUsed) * 10) / 10);
    const logId = `log-${Date.now().toString(36)}`;
    const entry: WearLogEntry = {
      id: logId,
      date: new Date().toISOString().slice(0, 10),
      timestamp: new Date().toISOString(),
      perfumeIds: [perfume.id],
      occasion: occ,
      tempC: weather.tempC,
      humidity: weather.humidity,
      sprays,
      mlUsed,
    };

    setState((prev) => ({
      ...prev,
      perfumes: prev.perfumes.map((p) =>
        p.id === perfume.id ? { ...p, remainingMl: nextMl } : p
      ),
      wearLogs: [entry, ...prev.wearLogs],
    }));

    setLastUndo({
      logId,
      label: `已記錄今日噴咗 ${perfume.brand} ${perfume.name}（餘 ${nextMl} ml）`,
      restoreMl: [{ id: perfume.id, prevMl }],
    });
  }

  function handleLogLayering(base: Perfume, top: Perfume, nickname: string) {
    const mlEach = 0.2;
    const nextBase = Math.max(0, Math.round((base.remainingMl - mlEach) * 10) / 10);
    const nextTop = Math.max(0, Math.round((top.remainingMl - mlEach) * 10) / 10);
    const logId = `log-${Date.now().toString(36)}`;
    const entry: WearLogEntry = {
      id: logId,
      date: new Date().toISOString().slice(0, 10),
      timestamp: new Date().toISOString(),
      perfumeIds: [base.id, top.id],
      recipeNickname: nickname,
      occasion,
      tempC: weather.tempC,
      humidity: weather.humidity,
      sprays: 4,
      mlUsed: 0.4,
    };

    setState((prev) => ({
      ...prev,
      perfumes: prev.perfumes.map((p) => {
        if (p.id === base.id) return { ...p, remainingMl: nextBase };
        if (p.id === top.id) return { ...p, remainingMl: nextTop };
        return p;
      }),
      wearLogs: [entry, ...prev.wearLogs],
    }));

    setLastUndo({
      logId,
      label: `已記錄今日疊噴「${nickname}」（兩支各扣 0.2 ml）`,
      restoreMl: [
        { id: base.id, prevMl: base.remainingMl },
        { id: top.id, prevMl: top.remainingMl },
      ],
    });
    setActiveTab("today");
  }

  function handleUndoLastLog() {
    if (!lastUndo) return;
    setState((prev) => ({
      ...prev,
      perfumes: prev.perfumes.map((p) => {
        const restore = lastUndo.restoreMl.find((r) => r.id === p.id);
        return restore ? { ...p, remainingMl: restore.prevMl } : p;
      }),
      wearLogs: prev.wearLogs.filter((l) => l.id !== lastUndo.logId),
    }));
    setLastUndo(null);
  }

  function handleSaveCustomRecipe(recipe: LayeringRecipe) {
    setState((prev) => ({
      ...prev,
      customRecipes: [recipe, ...prev.customRecipes],
    }));
    setHighlightedRecipeId(recipe.id);
  }

  function handleDeleteCustomRecipe(id: string) {
    setState((prev) => ({
      ...prev,
      customRecipes: prev.customRecipes.filter((r) => r.id !== id),
    }));
  }

  function handleInspectPerfume(perfumeId: string) {
    setSelectedPerfumeId(perfumeId);
    setActiveTab("cabinet");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleOpenRecipe(recipeId: string) {
    setHighlightedRecipeId(recipeId);
    setActiveTab("layering");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleToggleJapanCheck(itemId: string) {
    setState((prev) => ({
      ...prev,
      japanChecklist: {
        ...prev.japanChecklist,
        [itemId]: !prev.japanChecklist[itemId],
      },
    }));
  }

  const cabinetCountLabel =
    state.perfumes.length > 0 ? `${state.perfumes.length} 支香櫃` : "我的香櫃";

  return (
    <div className="min-h-screen flex flex-col bg-[var(--paper)] text-[var(--ink)] pb-20 md:pb-10">
      {/* Top workspace header (Brand outside menu, native spacing 500 weight) */}
      <header className="sticky top-0 z-30 border-b border-[var(--edge)] bg-[var(--paper)]/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-[70rem] items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="ts-title text-base text-[var(--ink)]">香櫃</span>
            <span className="hidden sm:inline text-xs text-[var(--ink-soft)]">
              {isPublic ? "Scent Cabinet · 通用版" : "Scent Cabinet · HK"}
            </span>
          </div>

          <nav aria-label="主要功能" className="hidden md:flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[15px] font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{item.id === "cabinet" ? cabinetCountLabel : item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowBackup(true)}
              className="ts-button-secondary !min-h-9 !px-2.5 !text-xs"
            >
              <Database className="h-3.5 w-3.5" aria-hidden="true" />
              <span>紀錄與備份</span>
              {state.wearLogs.length > 0 && (
                <span className="tabular-nums text-[var(--accent)] font-semibold">
                  ({state.wearLogs.length})
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() =>
                setState((prev) => ({
                  ...prev,
                  theme: prev.theme === "light" ? "dark" : "light",
                }))
              }
              aria-label={state.theme === "light" ? "切換深色模式" : "切換淺色模式"}
              className="ts-button-secondary !min-h-9 !w-9 !p-0"
            >
              {state.theme === "light" ? (
                <Moon className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Sun className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main workspace content */}
      <main className="mx-auto w-full max-w-[70rem] flex-1 px-4 py-6 sm:px-6">
        {activeTab === "today" && (
          <TodayPicker
            isPublic={isPublic}
            perfumes={state.perfumes}
            recipes={allRecipes}
            weather={weather}
            weatherLoading={weatherLoading}
            weatherError={weatherError}
            onRefreshWeather={refreshWeather}
            onChangeWeather={setWeather}
            includePlanned={state.includePlanned}
            onTogglePlanned={(next) =>
              setState((prev) => ({ ...prev, includePlanned: next }))
            }
            occasion={occasion}
            onChangeOccasion={setOccasion}
            palette={palette}
            onChangePalette={setPalette}
            onLogWear={handleLogWear}
            lastUndoLabel={lastUndo?.label ?? null}
            onUndoLastLog={handleUndoLastLog}
            onInspectPerfume={handleInspectPerfume}
            onOpenRecipe={handleOpenRecipe}
            onAddPerfume={handleAddPerfume}
            onLoadStarters={handleLoadStarters}
            onOpenScanner={() => setActiveTab("scanner")}
          />
        )}

        {activeTab === "cabinet" && (
          <CabinetDirectory
            isPublic={isPublic}
            perfumes={state.perfumes}
            selectedId={selectedPerfumeId}
            onSelectId={setSelectedPerfumeId}
            onUpdatePerfume={handleUpdatePerfume}
            onAddPerfume={handleAddPerfume}
            onDeletePerfume={handleDeletePerfume}
            onLoadStarters={handleLoadStarters}
            onOpenScanner={() => setActiveTab("scanner")}
            wearLogs={state.wearLogs}
          />
        )}

        {activeTab === "layering" && (
          <LayeringLab
            isPublic={isPublic}
            perfumes={state.perfumes}
            recipes={allRecipes}
            highlightedRecipeId={highlightedRecipeId}
            onLogLayering={handleLogLayering}
            onSaveCustomRecipe={handleSaveCustomRecipe}
            onDeleteCustomRecipe={handleDeleteCustomRecipe}
            onInspectPerfume={handleInspectPerfume}
            onOpenCabinet={() => setActiveTab("cabinet")}
          />
        )}

        {activeTab === "scanner" && (
          <OverlapScanner
            isPublic={isPublic}
            perfumes={state.perfumes}
            includePlanned={state.includePlanned}
            japanChecklist={state.japanChecklist}
            onToggleJapanCheck={handleToggleJapanCheck}
            onAddToCabinet={handleAddPerfume}
            onInspectPerfume={handleInspectPerfume}
          />
        )}
      </main>

      {/* Mobile bottom tab bar (thumb-friendly on iPhone PWA) */}
      <nav
        aria-label="手機版導覽"
        className="fixed bottom-0 inset-x-0 z-30 border-t border-[var(--edge)] bg-[var(--surface)]/95 backdrop-blur-xs md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="grid grid-cols-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  if (item.id === "cabinet") setSelectedPerfumeId(null);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium cursor-pointer ${
                  active ? "text-[var(--accent)]" : "text-[var(--ink-muted)]"
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span>{item.id === "cabinet" ? cabinetCountLabel : item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Backup & Wear Log modal */}
      {showBackup && (
        <BackupModal
          isPublic={isPublic}
          state={state}
          onClose={() => setShowBackup(false)}
          onImportState={(next) => setState(next)}
          onResetAll={() => {
            setState(getDefaultState(isPublic));
            setSelectedPerfumeId(null);
            setLastUndo(null);
          }}
          onDeleteLog={(logId) =>
            setState((prev) => ({
              ...prev,
              wearLogs: prev.wearLogs.filter((l) => l.id !== logId),
            }))
          }
        />
      )}
    </div>
  );
}

export default App;
