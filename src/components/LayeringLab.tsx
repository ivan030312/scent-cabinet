import { useId, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  Check,
  Layers,
  Plus,
  Trash2,
} from "lucide-react";
import { getPerfumeFlatNotes, getScentPalette } from "../lib/scentVisuals";
import type { LayeringRecipe, Perfume } from "../types";
import { PerfumeFlacon } from "./PerfumeFlacon";

interface LayeringLabProps {
  isPublic?: boolean;
  perfumes: Perfume[];
  recipes: LayeringRecipe[];
  highlightedRecipeId: string | null;
  onLogLayering: (base: Perfume, top: Perfume, nickname: string) => void;
  onSaveCustomRecipe: (recipe: LayeringRecipe) => void;
  onDeleteCustomRecipe: (id: string) => void;
  onInspectPerfume: (perfumeId: string) => void;
  onOpenCabinet?: () => void;
  theme?: "light" | "dark";
}

function getFallbackBrandName(id: string): string {
  return id
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatMl(value: number): string {
  return Number.isInteger(value) ? `${value}` : value.toFixed(1);
}

export function LayeringLab({
  isPublic = false,
  perfumes,
  recipes,
  highlightedRecipeId,
  onLogLayering,
  onSaveCustomRecipe,
  onDeleteCustomRecipe,
  onInspectPerfume,
  onOpenCabinet,
  theme = "light",
}: LayeringLabProps) {
  const isDark = theme === "dark";
  const arcGradientId = `alchemy-arc-${useId().replace(/:/g, "")}`;
  const kickerColor = isDark ? "var(--brass)" : "#785323";
  const [filter, setFilter] = useState<"all" | "warm_weather" | "cool_weather" | "lv">("all");
  const [baseId, setBaseId] = useState<string>(perfumes[0]?.id ?? "neroli-outrenoir");
  const [topId, setTopId] = useState<string>(perfumes[1]?.id ?? perfumes[0]?.id ?? "aux-paradis-osmanthus");
  const [customNickname, setCustomNickname] = useState("");
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const findPerfume = (id: string) => perfumes.find((p) => p.id === id);

  const filteredRecipes = useMemo(() => {
    return recipes.filter((r) => {
      if (filter === "warm_weather") {
        return r.seasons.includes("summer") || r.seasons.includes("spring");
      }
      if (filter === "cool_weather") {
        return r.seasons.includes("autumn") || r.seasons.includes("winter");
      }
      if (filter === "lv") {
        return r.planned || r.baseId.startsWith("lv-") || r.topId.startsWith("lv-");
      }
      return true;
    });
  }, [recipes, filter]);

  const basePerfume = findPerfume(baseId) ?? perfumes[0];
  const topPerfume = findPerfume(topId) ?? perfumes[1] ?? perfumes[0];

  const composerBaseNotes = useMemo(
    () => (basePerfume ? getPerfumeFlatNotes(basePerfume) : []),
    [basePerfume]
  );
  const composerTopNotes = useMemo(
    () => (topPerfume ? getPerfumeFlatNotes(topPerfume) : []),
    [topPerfume]
  );

  const composerBasePalette = useMemo(
    () =>
      basePerfume
        ? getScentPalette(basePerfume.scentoFamily, composerBaseNotes, basePerfume.name)
        : getScentPalette("wood", [], ""),
    [basePerfume, composerBaseNotes]
  );
  const composerTopPalette = useMemo(
    () =>
      topPerfume
        ? getScentPalette(topPerfume.scentoFamily, composerTopNotes, topPerfume.name)
        : getScentPalette("tea", [], ""),
    [topPerfume, composerTopNotes]
  );

  const customAnalysis = useMemo(() => {
    if (!basePerfume || !topPerfume) return null;
    const baseSet = new Set(composerBaseNotes.map((n) => n.toLowerCase()));
    const sharedSeen = new Set<string>();
    const shared: string[] = [];
    for (const note of composerTopNotes) {
      const key = note.toLowerCase();
      if (baseSet.has(key) && !sharedSeen.has(key)) {
        sharedSeen.add(key);
        shared.push(note);
      }
    }

    const warnings: string[] = [];
    if (basePerfume.id === topPerfume.id) {
      warnings.push("底香同面香揀咗同一支，直接單噴就得。");
    }
    if (basePerfume.soloOnly || topPerfume.soloOnly) {
      const soloNames = [basePerfume, topPerfume]
        .filter((p) => p.soloOnly)
        .map((p) => `${p.brand} ${p.name}`);
      warnings.push(
        `${soloNames.join("、")} 結構已極飽滿，建議保持單噴以免氣味互撞。`
      );
    }
    if (basePerfume.id === "oud-satin-mood" || topPerfume.id === "oud-satin-mood") {
      warnings.push("MFK Oud Satin Mood 擴散極強，疊噴務必嚴控底香上限 1 噴。");
    }
    if (basePerfume.longevityHours[0] < topPerfume.longevityHours[0] - 1) {
      warnings.push(
        `留意次序：${topPerfume.name}（${topPerfume.longevity}）比 ${basePerfume.name}（${basePerfume.longevity}）更持久，建議互換先噴重／長留香嗰支打底。`
      );
    }

    return { shared, warnings };
  }, [basePerfume, topPerfume, composerBaseNotes, composerTopNotes]);

  function handleSaveCustom(e: React.FormEvent) {
    e.preventDefault();
    if (!basePerfume || !topPerfume || basePerfume.id === topPerfume.id) return;
    const nickname =
      customNickname.trim() || `${basePerfume.name} × ${topPerfume.name}`;
    const recipe: LayeringRecipe = {
      id: `custom-${Date.now().toString(36)}`,
      nickname,
      subtitle: "自訂疊噴配方",
      baseId: basePerfume.id,
      baseSprays: basePerfume.id === "oud-satin-mood" ? "上限 1 噴（胸口）" : "1–2 噴（胸口）",
      topId: topPerfume.id,
      topSprays: "1–2 噴（頸側／手腕）",
      result:
        customAnalysis && customAnalysis.shared.length > 0
          ? `透過共通香材（${customAnalysis.shared.slice(0, 3).join("、")}）自然銜接，底調更立體。`
          : `以 ${basePerfume.scentoFamily} 打底，疊上 ${topPerfume.scentoFamily} 營造對比層次。`,
      bestOccasion: "按氣溫與場合靈活配搭",
      outfitSuggestion: basePerfume.outfitFormula,
      tempRangeC: [
        Math.min(basePerfume.tempRangeC[0], topPerfume.tempRangeC[0]),
        Math.max(basePerfume.tempRangeC[1], topPerfume.tempRangeC[1]),
      ],
      seasons: Array.from(new Set([...basePerfume.seasons, ...topPerfume.seasons])),
      occasions: ["campus", "cafe_date"],
      custom: true,
    };
    onSaveCustomRecipe(recipe);
    setCustomNickname("");
    setSavedNotice(`已儲存自訂食譜「${nickname}」`);
    window.setTimeout(() => setSavedNotice(null), 3500);
  }

  function handleSwapOrder() {
    if (!basePerfume || !topPerfume || basePerfume.id === topPerfume.id) return;
    setBaseId(topPerfume.id);
    setTopId(basePerfume.id);
  }

  const filterOptions = isPublic
    ? ([
        ["all", `全部 ${recipes.length} 組`],
        ["warm_weather", "春夏清爽"],
        ["cool_weather", "秋冬暖調"],
      ] as const)
    : ([
        ["all", `全部 ${recipes.length} 組`],
        ["warm_weather", "春夏清爽"],
        ["cool_weather", "秋冬暖調"],
        ["lv", "日本 LV 組合"],
      ] as const);

  const isSameBottle = Boolean(basePerfume && topPerfume && basePerfume.id === topPerfume.id);

  return (
    <section className="flex flex-col gap-6" aria-label="疊噴實驗室">
      {/* Editorial Atelier Header + Filter Pills */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <div className="atelier-kicker" style={{ color: kickerColor }}>
              Layering Atelier · 雙香調配台
            </div>
            <h1 className="atelier-display m-0 mt-1 text-[clamp(1.7rem,1.35rem+1vw,2.35rem)] leading-[1.08] tracking-[-0.02em] text-[var(--ink)]">
              疊噴實驗室
            </h1>
            <p className="mt-1.5 mb-0 text-sm text-[var(--ink-muted)] max-w-[54ch]">
              以留香結構與共通香材銜接兩支香氛，讓暖重底調貼膚托起清亮面香。
            </p>
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="食譜篩選">
            {filterOptions.map(([key, label]) => {
              const active = filter === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  aria-pressed={active}
                  className="rounded-full border px-3.5 py-1.5 text-xs font-medium cursor-pointer transition-colors"
                  style={
                    active
                      ? {
                          borderColor: "var(--accent)",
                          backgroundColor: "var(--accent)",
                          color: "var(--accent-ink)",
                        }
                      : {
                          borderColor: "var(--edge-strong)",
                          backgroundColor: "var(--surface)",
                          color: "var(--ink-muted)",
                        }
                  }
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Golden Ritual Bar */}
        <div
          className="atelier-inset rounded-2xl px-4 py-3.5 sm:px-5 sm:py-4"
          aria-label="疊噴黃金次序"
        >
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-5">
            <div className="shrink-0 flex items-center gap-2 lg:flex-col lg:items-start lg:gap-0.5 lg:pr-5 lg:border-r lg:border-[var(--edge)]">
              <span className="atelier-kicker" style={{ color: kickerColor }}>
                Golden Ritual
              </span>
              <span className="atelier-display text-lg leading-tight text-[var(--ink)]">
                黃金次序
              </span>
            </div>

            <div className="grid flex-1 min-w-0 grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto_auto_auto_minmax(0,1fr)] items-center gap-2 sm:gap-3">
              <div className="min-w-0">
                <div
                  className="text-[11px] font-semibold tracking-[0.04em]"
                  style={{ color: kickerColor }}
                >
                  第一步 · 底香 Base
                </div>
                <div className="mt-0.5 text-xs sm:text-[13px] text-[var(--ink)] leading-snug">
                  較重／暖甜／木質，胸口衫內 <span className="tabular-nums font-medium">1–2</span> 噴
                </div>
              </div>

              <ArrowRight
                className="h-3.5 w-3.5 text-[var(--ink-soft)] rotate-90 sm:rotate-0 justify-self-start sm:justify-self-center ml-1 sm:ml-0"
                aria-hidden="true"
              />

              <div className="justify-self-start sm:justify-self-center rounded-full border border-[var(--edge-strong)] bg-[var(--surface)] px-3 py-1 text-[11px] font-medium text-[var(--ink)] tabular-nums whitespace-nowrap">
                等 30 秒揮發定型
              </div>

              <ArrowRight
                className="h-3.5 w-3.5 text-[var(--ink-soft)] rotate-90 sm:rotate-0 justify-self-start sm:justify-self-center ml-1 sm:ml-0"
                aria-hidden="true"
              />

              <div className="min-w-0">
                <div className="text-[11px] font-semibold tracking-[0.04em] text-[var(--accent)]">
                  第二步 · 面香 Top
                </div>
                <div className="mt-0.5 text-xs sm:text-[13px] text-[var(--ink)] leading-snug">
                  柑橘／茶香／花香，頸側或手腕 <span className="tabular-nums font-medium">1–2</span> 噴
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main layout: Alchemy Dual-Flacon Recipes + Sticky Interactive Composer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Recipes list */}
        <div className="lg:col-span-7 flex flex-col gap-4 min-w-0">
          {filteredRecipes.length === 0 && (
            <div className="atelier-card rounded-[1.35rem] p-6 text-sm text-[var(--ink-muted)] flex flex-col gap-3">
              <div className="atelier-display text-xl text-[var(--ink)]">
                {perfumes.length < 2
                  ? "加入至少 2 支香水即可解鎖自訂疊噴配對機"
                  : "暫時未有符合篩選嘅疊噴食譜"}
              </div>
              <p className="m-0 text-xs sm:text-sm leading-relaxed text-[var(--ink-muted)]">
                {perfumes.length < 2
                  ? "先去「我的香櫃」由 24,256 支 Fragrantica 香水庫搜尋並加入你擁有嘅香水，就可以即時自動檢查共通香材、留香次序同儲存疊噴食譜。"
                  : "你可以喺右邊「自訂疊噴配對機」揀你香櫃內任意兩支香水，系統會幫你比對共通銜接香材並提醒噴灑先後次序。"}
              </p>
              {perfumes.length < 2 && onOpenCabinet && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={onOpenCabinet}
                    className="ts-button !min-h-9 !px-4 !text-xs"
                  >
                    去我的香櫃加香水
                  </button>
                </div>
              )}
            </div>
          )}

          {filteredRecipes.map((recipe, index) => {
            const base = findPerfume(recipe.baseId);
            const top = findPerfume(recipe.topId);
            const isHighlighted = highlightedRecipeId === recipe.id;

            const baseNotes = base ? getPerfumeFlatNotes(base) : [];
            const topNotes = top ? getPerfumeFlatNotes(top) : [];
            const basePalette = getScentPalette(
              base?.scentoFamily,
              baseNotes,
              base?.name ?? recipe.baseId
            );
            const topPalette = getScentPalette(
              top?.scentoFamily,
              topNotes,
              top?.name ?? recipe.topId
            );

            const baseAura = isDark ? basePalette.auraDark : basePalette.auraLight;
            const topAura = isDark ? topPalette.auraDark : topPalette.auraLight;
            const baseTint = isDark ? basePalette.accentTintDark : basePalette.accentTintLight;
            const topTint = isDark ? topPalette.accentTintDark : topPalette.accentTintLight;

            const alchemyGradient = `linear-gradient(90deg, ${basePalette.juiceBottom} 0%, ${basePalette.juiceTop} 46%, ${topPalette.juiceTop} 58%, ${topPalette.juiceBottom} 100%)`;

            return (
              <article
                key={recipe.id}
                className="relative overflow-hidden atelier-card rounded-[1.35rem] p-4 sm:p-5 atelier-enter min-w-0"
                style={{
                  animationDelay: `${Math.min(index * 45, 220)}ms`,
                  ...(isHighlighted
                    ? {
                        borderColor: "var(--accent)",
                        boxShadow: "0 0 0 1px var(--accent), var(--card-shadow-lg)",
                        backgroundImage: `radial-gradient(circle at 12% 18%, ${baseAura}, transparent 52%), radial-gradient(circle at 88% 82%, ${topAura}, transparent 52%)`,
                      }
                    : undefined),
                }}
              >
                {/* 3px Luminous Alchemy Gradient Accent Bar */}
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-[3px]"
                  style={{ background: alchemyGradient }}
                />

                {/* Card Header */}
                <div className="flex flex-wrap items-start justify-between gap-3 pt-1">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-medium text-[var(--ink-soft)]">
                      <span>{recipe.subtitle}</span>
                      {recipe.planned && (
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                          style={{
                            backgroundColor: "var(--brass-soft)",
                            color: kickerColor,
                          }}
                        >
                          預定日本 LV 組合
                        </span>
                      )}
                      {recipe.custom && (
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                          style={{
                            backgroundColor: "var(--accent-soft)",
                            color: "var(--accent)",
                          }}
                        >
                          自訂食譜
                        </span>
                      )}
                      {isHighlighted && (
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                          style={{
                            backgroundColor: "var(--accent)",
                            color: "var(--accent-ink)",
                          }}
                        >
                          已標記配方
                        </span>
                      )}
                    </div>
                    <h2 className="atelier-display m-0 mt-1 text-[1.35rem] leading-[1.18] text-[var(--ink)] break-words">
                      {recipe.nickname}
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setBaseId(recipe.baseId);
                        setTopId(recipe.topId);
                      }}
                      className="ts-button-secondary !min-h-8 !rounded-full !px-3 !text-xs"
                    >
                      載入微調
                    </button>
                    {base && top && (
                      <button
                        type="button"
                        onClick={() => onLogLayering(base, top, recipe.nickname)}
                        className="ts-button !min-h-8 !rounded-full !px-3.5 !text-xs"
                      >
                        記錄今日疊噴
                      </button>
                    )}
                    {recipe.custom && (
                      <button
                        type="button"
                        onClick={() => onDeleteCustomRecipe(recipe.id)}
                        aria-label={`刪除 ${recipe.nickname}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--edge)] text-[var(--danger-ink)] hover:border-[var(--danger-ink)] transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Alchemy Stage: Base Flacon -> 30s Bridge -> Top Flacon */}
                <div className="mt-4 atelier-inset rounded-2xl p-3 sm:p-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2.5 sm:gap-2">
                    {/* Base Perfume Chamber */}
                    <div
                      className="group relative flex items-center gap-2.5 rounded-xl border border-[var(--edge)] bg-[var(--surface)] px-2.5 py-2 min-w-0"
                      style={{
                        backgroundImage: `radial-gradient(circle at 18% 50%, ${baseTint}, transparent 72%)`,
                      }}
                    >
                      <button
                        type="button"
                        disabled={!base}
                        onClick={() => base && onInspectPerfume(base.id)}
                        aria-label={base ? `查看底香 ${base.brand} ${base.name}` : recipe.baseId}
                        className="shrink-0 flex items-center justify-center rounded-lg p-0.5 text-[var(--ink)] transition-transform duration-200 group-hover:-translate-y-0.5 disabled:opacity-70 disabled:cursor-default cursor-pointer"
                      >
                        <PerfumeFlacon
                          brand={base?.brand ?? getFallbackBrandName(recipe.baseId)}
                          name={base?.name ?? recipe.baseId}
                          concentration={base?.concentration}
                          family={base?.scentoFamily}
                          notes={baseNotes}
                          category={base?.category ?? "planned"}
                          bottleMl={base?.bottleMl ?? 50}
                          remainingMl={base?.remainingMl ?? 50}
                          imageUrl={base?.imageUrl}
                          fragranticaId={base?.fragranticaId}
                          size="xs"
                        />
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.04em] text-[var(--ink-soft)]">
                          <span
                            className="inline-block h-1.5 w-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: basePalette.dotColor }}
                            aria-hidden="true"
                          />
                          <span className="truncate">第一步 · 底香 Base</span>
                        </div>
                        <button
                          type="button"
                          disabled={!base}
                          onClick={() => base && onInspectPerfume(base.id)}
                          className="mt-0.5 block w-full text-left text-[13px] font-semibold leading-snug text-[var(--ink)] hover:text-[var(--accent)] disabled:cursor-default disabled:hover:text-[var(--ink)] cursor-pointer break-words"
                        >
                          {base ? `${base.brand} ${base.name}` : recipe.baseId}
                        </button>
                        <div className="mt-0.5 text-[11px] text-[var(--ink-muted)] leading-snug">
                          {recipe.baseSprays}
                        </div>
                      </div>
                    </div>

                    {/* Architectural 30s Bridge Badge */}
                    <div className="flex sm:flex-col items-center justify-center gap-1.5 px-1 py-0.5 shrink-0">
                      <span
                        aria-hidden="true"
                        className="h-px w-6 sm:w-10 rounded-full"
                        style={{ background: alchemyGradient, opacity: 0.72 }}
                      />
                      <span
                        className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold tracking-[0.02em] text-[var(--ink)] whitespace-nowrap tabular-nums"
                        style={{
                          borderColor: "var(--edge-strong)",
                          backgroundColor: "var(--surface)",
                          backgroundImage: `linear-gradient(90deg, ${baseTint}, ${topTint})`,
                        }}
                      >
                        <ArrowRight
                          className="h-3 w-3 rotate-90 sm:rotate-0 text-[var(--ink-muted)]"
                          aria-hidden="true"
                        />
                        <span>等 30 秒</span>
                      </span>
                      <span
                        aria-hidden="true"
                        className="h-px w-6 sm:w-10 rounded-full"
                        style={{ background: alchemyGradient, opacity: 0.72 }}
                      />
                    </div>

                    {/* Top Perfume Chamber */}
                    <div
                      className="group relative flex items-center gap-2.5 rounded-xl border border-[var(--edge)] bg-[var(--surface)] px-2.5 py-2 min-w-0"
                      style={{
                        backgroundImage: `radial-gradient(circle at 18% 50%, ${topTint}, transparent 72%)`,
                      }}
                    >
                      <button
                        type="button"
                        disabled={!top}
                        onClick={() => top && onInspectPerfume(top.id)}
                        aria-label={top ? `查看面香 ${top.brand} ${top.name}` : recipe.topId}
                        className="shrink-0 flex items-center justify-center rounded-lg p-0.5 text-[var(--ink)] transition-transform duration-200 group-hover:-translate-y-0.5 disabled:opacity-70 disabled:cursor-default cursor-pointer"
                      >
                        <PerfumeFlacon
                          brand={top?.brand ?? getFallbackBrandName(recipe.topId)}
                          name={top?.name ?? recipe.topId}
                          concentration={top?.concentration}
                          family={top?.scentoFamily}
                          notes={topNotes}
                          category={top?.category ?? "planned"}
                          bottleMl={top?.bottleMl ?? 50}
                          remainingMl={top?.remainingMl ?? 50}
                          imageUrl={top?.imageUrl}
                          fragranticaId={top?.fragranticaId}
                          size="xs"
                        />
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.04em] text-[var(--ink-soft)]">
                          <span
                            className="inline-block h-1.5 w-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: topPalette.dotColor }}
                            aria-hidden="true"
                          />
                          <span className="truncate">第二步 · 面香 Top</span>
                        </div>
                        <button
                          type="button"
                          disabled={!top}
                          onClick={() => top && onInspectPerfume(top.id)}
                          className="mt-0.5 block w-full text-left text-[13px] font-semibold leading-snug text-[var(--ink)] hover:text-[var(--accent)] disabled:cursor-default disabled:hover:text-[var(--ink)] cursor-pointer break-words"
                        >
                          {top ? `${top.brand} ${top.name}` : recipe.topId}
                        </button>
                        <div className="mt-0.5 text-[11px] text-[var(--ink-muted)] leading-snug">
                          {recipe.topSprays}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Sensory Result & Styling Notes */}
                <p className="mt-4 mb-0 text-[14px] text-[var(--ink)] leading-[1.65]">
                  {recipe.result}
                </p>
                {recipe.altNote && (
                  <p className="mt-2 mb-0 text-xs text-[var(--ink-muted)] leading-relaxed">
                    <span className="font-semibold text-[var(--ink)]">變化玩法：</span>
                    {recipe.altNote}
                  </p>
                )}

                <div className="mt-3.5 pt-3 border-t border-[var(--edge)] flex flex-col gap-1.5 sm:flex-row sm:flex-wrap sm:gap-x-5 sm:gap-y-1 text-xs text-[var(--ink-soft)]">
                  <span>
                    <span className="font-medium text-[var(--ink-muted)]">場合：</span>
                    {recipe.bestOccasion}
                  </span>
                  <span>
                    <span className="font-medium text-[var(--ink-muted)]">穿搭：</span>
                    {recipe.outfitSuggestion}
                  </span>
                </div>
              </article>
            );
          })}
        </div>

        {/* Sticky Interactive Dual-Flacon Custom Composer Stage */}
        <aside className="relative overflow-hidden lg:col-span-5 lg:sticky lg:top-20 atelier-card-elevated rounded-[1.5rem] p-5 flex flex-col gap-4 min-w-0">
          {perfumes.length >= 2 && (
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-[3px]"
              style={{
                background: `linear-gradient(90deg, ${composerBasePalette.juiceBottom} 0%, ${composerBasePalette.juiceTop} 46%, ${composerTopPalette.juiceTop} 58%, ${composerTopPalette.juiceBottom} 100%)`,
              }}
            />
          )}

          <div className="pt-0.5">
            <div
              className="inline-flex items-center gap-1.5 atelier-kicker"
              style={{ color: kickerColor }}
            >
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              自訂疊噴配對機
            </div>
            <h2 className="atelier-display mt-1 mb-0 text-[1.5rem] leading-[1.15] text-[var(--ink)]">
              試配你櫃入面任意兩支
            </h2>
          </div>

          {perfumes.length < 2 ? (
            <div className="atelier-inset rounded-2xl p-4 flex flex-col gap-3">
              <p className="m-0 text-xs sm:text-sm text-[var(--ink-muted)] leading-relaxed">
                目前香櫃有 <span className="tabular-nums font-medium text-[var(--ink)]">{perfumes.length}</span> 支香水，至少需要 2 支先可以進行疊噴配對。
              </p>
              {onOpenCabinet && (
                <div>
                  <button
                    type="button"
                    onClick={onOpenCabinet}
                    className="ts-button-secondary !min-h-9 !text-xs"
                  >
                    去我的香櫃加香水
                  </button>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleSaveCustom} className="flex flex-col gap-4 text-sm">
              {/* Live Visual Alchemy Stage */}
              {basePerfume && topPerfume && (
                <div
                  className="relative overflow-hidden rounded-2xl border border-[var(--edge)] px-3 pt-4 pb-3.5 sm:px-4"
                  style={{
                    backgroundColor: "var(--surface-subtle)",
                    backgroundImage: `radial-gradient(circle at 20% 42%, ${
                      isDark ? composerBasePalette.auraDark : composerBasePalette.auraLight
                    }, transparent 60%), radial-gradient(circle at 80% 42%, ${
                      isDark ? composerTopPalette.auraDark : composerTopPalette.auraLight
                    }, transparent 60%)`,
                  }}
                >
                  <div className="relative grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-1.5 sm:gap-2">
                    {/* Base Flacon Pedestal */}
                    <button
                      type="button"
                      onClick={() => onInspectPerfume(basePerfume.id)}
                      className="group flex flex-col items-center text-center min-w-0 cursor-pointer focus-visible:outline-offset-4"
                      aria-label={`查看底香 ${basePerfume.brand} ${basePerfume.name}`}
                    >
                      <span className="mb-1 text-[10px] font-semibold tracking-[0.08em] text-[var(--ink-soft)]">
                        底香 Base
                      </span>
                      <div className="text-[var(--ink)] transition-transform duration-200 group-hover:-translate-y-1">
                        <PerfumeFlacon
                          brand={basePerfume.brand}
                          name={basePerfume.name}
                          concentration={basePerfume.concentration}
                          family={basePerfume.scentoFamily}
                          notes={composerBaseNotes}
                          category={basePerfume.category}
                          bottleMl={basePerfume.bottleMl}
                          remainingMl={basePerfume.remainingMl}
                          imageUrl={basePerfume.imageUrl}
                          fragranticaId={basePerfume.fragranticaId}
                          size="sm"
                        />
                      </div>
                      <div className="atelier-shelf-plank -mt-1 max-w-[92px]" />
                      <span className="mt-2 block w-full truncate text-xs font-semibold text-[var(--ink)] group-hover:text-[var(--accent)]">
                        {basePerfume.name}
                      </span>
                      <span className="text-[10px] text-[var(--ink-soft)] tabular-nums">
                        {basePerfume.category === "planned"
                          ? "預定入手"
                          : `${formatMl(basePerfume.remainingMl)} / ${formatMl(basePerfume.bottleMl)} ml`}
                      </span>
                    </button>

                    {/* Luminous Connecting Arc */}
                    <div className="flex flex-col items-center justify-center self-center -mt-4 px-0.5 shrink-0">
                      <svg
                        viewBox="0 0 68 34"
                        className="w-12 h-6 sm:w-[68px] sm:h-[34px] overflow-visible"
                        aria-hidden="true"
                      >
                        <defs>
                          <linearGradient
                            id={arcGradientId}
                            x1="0%"
                            y1="100%"
                            x2="100%"
                            y2="100%"
                          >
                            <stop offset="0%" stopColor={composerBasePalette.juiceBottom} />
                            <stop offset="50%" stopColor={composerBasePalette.juiceTop} />
                            <stop offset="100%" stopColor={composerTopPalette.juiceBottom} />
                          </linearGradient>
                        </defs>
                        <path
                          d="M3 28 Q34 -4 65 28"
                          fill="none"
                          stroke={isSameBottle ? "var(--edge-strong)" : `url(#${arcGradientId})`}
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeDasharray={isSameBottle ? "3 4" : undefined}
                        />
                        {!isSameBottle && (
                          <>
                            <circle cx="3" cy="28" r="2.6" fill={composerBasePalette.dotColor} />
                            <circle cx="34" cy="12" r="2.2" fill={composerBasePalette.juiceTop} opacity="0.9" />
                            <circle cx="65" cy="28" r="2.6" fill={composerTopPalette.dotColor} />
                          </>
                        )}
                      </svg>
                      <span
                        className="mt-0.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold text-[var(--ink)] whitespace-nowrap tabular-nums"
                        style={{
                          borderColor: "var(--edge-strong)",
                          backgroundColor: "var(--surface)",
                        }}
                      >
                        {isSameBottle ? "同一支" : "等 30 秒"}
                      </span>
                    </div>

                    {/* Top Flacon Pedestal */}
                    <button
                      type="button"
                      onClick={() => onInspectPerfume(topPerfume.id)}
                      className="group flex flex-col items-center text-center min-w-0 cursor-pointer focus-visible:outline-offset-4"
                      aria-label={`查看面香 ${topPerfume.brand} ${topPerfume.name}`}
                    >
                      <span className="mb-1 text-[10px] font-semibold tracking-[0.08em] text-[var(--ink-soft)]">
                        面香 Top
                      </span>
                      <div className="text-[var(--ink)] transition-transform duration-200 group-hover:-translate-y-1">
                        <PerfumeFlacon
                          brand={topPerfume.brand}
                          name={topPerfume.name}
                          concentration={topPerfume.concentration}
                          family={topPerfume.scentoFamily}
                          notes={composerTopNotes}
                          category={topPerfume.category}
                          bottleMl={topPerfume.bottleMl}
                          remainingMl={topPerfume.remainingMl}
                          imageUrl={topPerfume.imageUrl}
                          fragranticaId={topPerfume.fragranticaId}
                          size="sm"
                        />
                      </div>
                      <div className="atelier-shelf-plank -mt-1 max-w-[92px]" />
                      <span className="mt-2 block w-full truncate text-xs font-semibold text-[var(--ink)] group-hover:text-[var(--accent)]">
                        {topPerfume.name}
                      </span>
                      <span className="text-[10px] text-[var(--ink-soft)] tabular-nums">
                        {topPerfume.category === "planned"
                          ? "預定入手"
                          : `${formatMl(topPerfume.remainingMl)} / ${formatMl(topPerfume.bottleMl)} ml`}
                      </span>
                    </button>
                  </div>

                  {/* Harmony Strip + Quick Swap */}
                  <div className="mt-3 pt-2.5 border-t border-[var(--edge)] flex items-center justify-between gap-2 text-[11px]">
                    <div className="flex items-center gap-1.5 min-w-0 text-[var(--ink-muted)]">
                      <span
                        className="inline-block h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: composerBasePalette.dotColor }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{composerBasePalette.labelZh}</span>
                      <span aria-hidden="true" className="text-[var(--ink-soft)]">×</span>
                      <span
                        className="inline-block h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: composerTopPalette.dotColor }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{composerTopPalette.labelZh}</span>
                    </div>

                    <button
                      type="button"
                      onClick={handleSwapOrder}
                      disabled={isSameBottle}
                      className="shrink-0 inline-flex items-center gap-1 rounded-full border border-[var(--edge-strong)] bg-[var(--surface)] px-2.5 py-0.5 text-[10px] font-medium text-[var(--ink)] hover:border-[var(--accent)] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors"
                    >
                      <ArrowLeftRight className="h-3 w-3" aria-hidden="true" />
                      <span>互換</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Bottle Selectors */}
              <div className="flex flex-col gap-3">
                <label className="flex flex-col gap-1.5 min-w-0">
                  <span className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-muted)]">
                    <span
                      className="inline-block h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: composerBasePalette.dotColor }}
                      aria-hidden="true"
                    />
                    底香 Base（先噴胸口）
                  </span>
                  <select
                    value={basePerfume?.id ?? baseId}
                    onChange={(e) => setBaseId(e.target.value)}
                    className="w-full min-w-0 rounded-xl border border-[var(--edge-strong)] bg-[var(--paper)] px-3 py-2.5 text-[13px] text-[var(--ink)]"
                  >
                    {perfumes.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.brand} – {p.name} ({p.longevity})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1.5 min-w-0">
                  <span className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-muted)]">
                    <span
                      className="inline-block h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: composerTopPalette.dotColor }}
                      aria-hidden="true"
                    />
                    面香 Top（30 秒後噴頸側）
                  </span>
                  <select
                    value={topPerfume?.id ?? topId}
                    onChange={(e) => setTopId(e.target.value)}
                    className="w-full min-w-0 rounded-xl border border-[var(--edge-strong)] bg-[var(--paper)] px-3 py-2.5 text-[13px] text-[var(--ink)]"
                  >
                    {perfumes.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.brand} – {p.name} ({p.longevity})
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {/* Guardrail Analysis & Blotter Bridging Notes */}
              {customAnalysis && (
                <div className="atelier-inset rounded-2xl p-3.5 sm:p-4 flex flex-col gap-3 text-xs">
                  {customAnalysis.warnings.map((w) => (
                    <div
                      key={w}
                      className="flex items-start gap-2 rounded-xl border px-3 py-2 leading-relaxed"
                      style={{
                        backgroundColor: "var(--warn-bg)",
                        borderColor: "var(--warn-edge)",
                        color: "var(--warn-ink)",
                      }}
                    >
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{w}</span>
                    </div>
                  ))}

                  <div className="flex flex-col gap-1.5">
                    <span className="text-[11px] font-medium text-[var(--ink-soft)]">
                      共通銜接香材
                    </span>
                    {customAnalysis.shared.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {customAnalysis.shared.map((note) => (
                          <span key={note} className="atelier-note-chip">
                            <span
                              aria-hidden="true"
                              className="inline-block h-1.5 w-1.5 rounded-full shrink-0"
                              style={{
                                background: `linear-gradient(135deg, ${composerBasePalette.dotColor}, ${composerTopPalette.dotColor})`,
                              }}
                            />
                            {note}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="font-medium text-[var(--ink)]">
                        無重疊主材（走反差互補路線）
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col gap-1 pt-2 border-t border-[var(--edge)] text-[var(--ink-muted)] leading-relaxed">
                    <div>
                      <span className="text-[var(--ink-soft)]">底香基調：</span>
                      {basePerfume?.pyramid.base.join("、")}
                    </div>
                    <div>
                      <span className="text-[var(--ink-soft)]">面香前中調：</span>
                      {[...(topPerfume?.pyramid.top ?? []), ...(topPerfume?.pyramid.heart ?? [])]
                        .slice(0, 5)
                        .join("、")}
                    </div>
                  </div>
                </div>
              )}

              {/* Nickname Input */}
              <label className="flex flex-col gap-1.5 min-w-0">
                <span className="text-xs font-medium text-[var(--ink-muted)]">
                  幫呢組改個名（選填）
                </span>
                <input
                  type="text"
                  value={customNickname}
                  onChange={(e) => setCustomNickname(e.target.value)}
                  placeholder="例如：秋夜煙燻無花果茶"
                  className="w-full min-w-0 rounded-xl border border-[var(--edge-strong)] bg-[var(--paper)] px-3 py-2.5 text-[13px] text-[var(--ink)]"
                />
              </label>

              {savedNotice && (
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ok-ink)]">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  {savedNotice}
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-0.5">
                <button
                  type="submit"
                  disabled={!basePerfume || !topPerfume || isSameBottle}
                  className="ts-button flex-1 min-w-[10.5rem]"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  儲存做自訂食譜
                </button>
                {basePerfume && topPerfume && !isSameBottle && (
                  <button
                    type="button"
                    onClick={() =>
                      onLogLayering(
                        basePerfume,
                        topPerfume,
                        customNickname.trim() || `${basePerfume.name} × ${topPerfume.name}`
                      )
                    }
                    className="ts-button-secondary"
                  >
                    即噴記錄
                  </button>
                )}
              </div>
            </form>
          )}
        </aside>
      </div>
    </section>
  );
}
