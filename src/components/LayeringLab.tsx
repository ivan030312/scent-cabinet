import { useMemo, useState } from "react";
import { AlertTriangle, ArrowRight, Check, Layers, Plus, Trash2 } from "lucide-react";
import type { LayeringRecipe, Perfume } from "../types";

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
}: LayeringLabProps) {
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

  const customAnalysis = useMemo(() => {
    if (!basePerfume || !topPerfume) return null;
    const baseNotes = [
      ...basePerfume.pyramid.top,
      ...basePerfume.pyramid.heart,
      ...basePerfume.pyramid.base,
    ];
    const topNotes = [
      ...topPerfume.pyramid.top,
      ...topPerfume.pyramid.heart,
      ...topPerfume.pyramid.base,
    ];
    const baseSet = new Set(baseNotes.map((n) => n.toLowerCase()));
    const shared = topNotes.filter((n) => baseSet.has(n.toLowerCase()));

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
  }, [basePerfume, topPerfume]);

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

  return (
    <section className="flex flex-col gap-6" aria-label="疊噴實驗室">
      {/* Header + Golden rules */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="ts-title m-0 text-[clamp(1.3rem,1.05rem+0.7vw,1.7rem)] text-[var(--ink)]">
            疊噴實驗室
          </h1>
          <p className="mt-1 mb-0 text-sm text-[var(--ink-muted)]">
            黃金次序：先噴較重／暖甜／木質 Base（胸口衫內 1–2 噴）→ 等 30 秒 → 再噴柑橘／茶香／花香 Top（頸側或手腕 1–2 噴）。
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="食譜篩選">
          {(isPublic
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
              ] as const)
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              aria-pressed={filter === key}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                filter === key
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--ink)]"
                  : "border-[var(--edge)] bg-[var(--surface)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Main layout: Tested recipes + Custom Composer Worktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Recipes list */}
        <div className="lg:col-span-7 flex flex-col gap-3.5">
          {filteredRecipes.length === 0 && (
            <div className="rounded-2xl border border-[var(--edge)] bg-[var(--surface)] p-6 text-sm text-[var(--ink-muted)] flex flex-col gap-3">
              <div className="font-semibold text-[var(--ink)]">
                {perfumes.length < 2
                  ? "加入至少 2 支香水即可解鎖自訂疊噴配對機"
                  : "暫時未有自訂疊噴食譜"}
              </div>
              <p className="m-0 text-xs leading-relaxed">
                {perfumes.length < 2
                  ? "先去「我的香櫃」由 24,256 支 Fragrantica 香水庫搜尋並加入你擁有嘅香水，就可以即時自動檢查共通香材、留香次序同儲存疊噴食譜。"
                  : "你可以喺右邊「自訂疊噴配對機」揀你香櫃內任意兩支香水，系統會幫你比對共通銜接香材並提醒噴灑先後次序。"}
              </p>
              {perfumes.length < 2 && onOpenCabinet && (
                <div>
                  <button
                    type="button"
                    onClick={onOpenCabinet}
                    className="ts-button !min-h-9 !px-3.5 !text-xs"
                  >
                    去我的香櫃加香水
                  </button>
                </div>
              )}
            </div>
          )}
          {filteredRecipes.map((recipe) => {
            const base = findPerfume(recipe.baseId);
            const top = findPerfume(recipe.topId);
            const isHighlighted = highlightedRecipeId === recipe.id;

            return (
              <article
                key={recipe.id}
                className={`rounded-2xl border p-4 transition-colors ${
                  isHighlighted
                    ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                    : "border-[var(--edge)] bg-[var(--surface)]"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="text-xs text-[var(--ink-soft)]">
                      {recipe.subtitle}
                      {recipe.planned ? " · 預定日本 LV 組合" : ""}
                      {recipe.custom ? " · 自訂食譜" : ""}
                    </div>
                    <h2 className="m-0 mt-0.5 text-lg font-semibold text-[var(--ink)]">
                      {recipe.nickname}
                    </h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setBaseId(recipe.baseId);
                        setTopId(recipe.topId);
                      }}
                      className="ts-button-secondary !min-h-8 !px-2.5 !text-xs"
                    >
                      載入微調
                    </button>
                    {base && top && (
                      <button
                        type="button"
                        onClick={() => onLogLayering(base, top, recipe.nickname)}
                        className="ts-button !min-h-8 !px-3 !text-xs"
                      >
                        記錄今日疊噴
                      </button>
                    )}
                    {recipe.custom && (
                      <button
                        type="button"
                        onClick={() => onDeleteCustomRecipe(recipe.id)}
                        aria-label={`刪除 ${recipe.nickname}`}
                        className="p-1.5 text-[var(--danger-ink)] hover:opacity-80 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Sequence: Base -> 30s -> Top */}
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-2.5">
                  <div className="rounded-xl border border-[var(--edge)] bg-[var(--paper)] p-3">
                    <div className="text-[11px] text-[var(--ink-soft)]">
                      第一步 · 打底 Base
                    </div>
                    <button
                      type="button"
                      onClick={() => base && onInspectPerfume(base.id)}
                      className="mt-0.5 text-left text-sm font-semibold text-[var(--ink)] hover:text-[var(--accent)] cursor-pointer"
                    >
                      {base ? `${base.brand} ${base.name}` : recipe.baseId}
                    </button>
                    <div className="mt-0.5 text-xs text-[var(--ink-muted)]">
                      {recipe.baseSprays}
                    </div>
                  </div>

                  <div className="flex items-center justify-center gap-1 text-xs text-[var(--ink-soft)] py-0.5">
                    <ArrowRight className="h-4 w-4 rotate-90 sm:rotate-0" aria-hidden="true" />
                    <span>等 30 秒</span>
                  </div>

                  <div className="rounded-xl border border-[var(--edge)] bg-[var(--paper)] p-3">
                    <div className="text-[11px] text-[var(--ink-soft)]">
                      第二步 · 面香 Top
                    </div>
                    <button
                      type="button"
                      onClick={() => top && onInspectPerfume(top.id)}
                      className="mt-0.5 text-left text-sm font-semibold text-[var(--ink)] hover:text-[var(--accent)] cursor-pointer"
                    >
                      {top ? `${top.brand} ${top.name}` : recipe.topId}
                    </button>
                    <div className="mt-0.5 text-xs text-[var(--ink-muted)]">
                      {recipe.topSprays}
                    </div>
                  </div>
                </div>

                <p className="mt-3 mb-0 text-sm text-[var(--ink)] leading-relaxed">
                  {recipe.result}
                </p>
                {recipe.altNote && (
                  <p className="mt-1 mb-0 text-xs text-[var(--ink-muted)]">
                    變化玩法：{recipe.altNote}
                  </p>
                )}
                <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--ink-soft)]">
                  <span>場合：{recipe.bestOccasion}</span>
                  <span>穿搭：{recipe.outfitSuggestion}</span>
                </div>
              </article>
            );
          })}
        </div>

        {/* Custom Layering Worktop */}
        <aside className="lg:col-span-5 lg:sticky lg:top-20 rounded-2xl border border-[var(--edge-strong)] bg-[var(--surface)] p-5 flex flex-col gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)]">
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              自訂疊噴配對機
            </div>
            <h2 className="ts-title mt-1 mb-0 text-lg text-[var(--ink)]">
              試配你櫃入面任意兩支
            </h2>
          </div>

          {perfumes.length < 2 ? (
            <p className="m-0 text-xs text-[var(--ink-muted)] leading-relaxed">
              目前香櫃有 {perfumes.length} 支香水，至少需要 2 支先可以進行疊噴配對。
            </p>
          ) : (
            <form onSubmit={handleSaveCustom} className="flex flex-col gap-3.5 text-sm">
            <label className="flex flex-col gap-1">
              <span className="text-xs text-[var(--ink-muted)]">底香 Base（先噴胸口）</span>
              <select
                value={baseId}
                onChange={(e) => setBaseId(e.target.value)}
                className="rounded-lg border border-[var(--edge-strong)] bg-[var(--paper)] px-3 py-2 text-[var(--ink)]"
              >
                {perfumes.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.brand} – {p.name} ({p.longevity})
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs text-[var(--ink-muted)]">面香 Top（30 秒後噴頸側）</span>
              <select
                value={topId}
                onChange={(e) => setTopId(e.target.value)}
                className="rounded-lg border border-[var(--edge-strong)] bg-[var(--paper)] px-3 py-2 text-[var(--ink)]"
              >
                {perfumes.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.brand} – {p.name} ({p.longevity})
                  </option>
                ))}
              </select>
            </label>

            {customAnalysis && (
              <div className="rounded-xl border border-[var(--edge)] bg-[var(--paper)] p-3.5 flex flex-col gap-2.5 text-xs">
                {customAnalysis.warnings.map((w) => (
                  <div
                    key={w}
                    className="flex items-start gap-2 rounded-lg border px-2.5 py-2"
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

                <div>
                  <span className="text-[var(--ink-soft)]">共通銜接香材：</span>
                  <span className="font-medium text-[var(--ink)]">
                    {customAnalysis.shared.length > 0
                      ? customAnalysis.shared.join("、")
                      : "無重疊主材（走反差互補路線）"}
                  </span>
                </div>
                <div className="text-[var(--ink-muted)]">
                  底香基調：{basePerfume?.pyramid.base.join("、")}
                </div>
                <div className="text-[var(--ink-muted)]">
                  面香前中調：
                  {[...(topPerfume?.pyramid.top ?? []), ...(topPerfume?.pyramid.heart ?? [])]
                    .slice(0, 5)
                    .join("、")}
                </div>
              </div>
            )}

            <label className="flex flex-col gap-1">
              <span className="text-xs text-[var(--ink-muted)]">幫呢組改個名（選填）</span>
              <input
                type="text"
                value={customNickname}
                onChange={(e) => setCustomNickname(e.target.value)}
                placeholder="例如：秋夜煙燻無花果茶"
                className="rounded-lg border border-[var(--edge-strong)] bg-[var(--paper)] px-3 py-2 text-[var(--ink)]"
              />
            </label>

            {savedNotice && (
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ok-ink)]">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                {savedNotice}
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="submit"
                disabled={!basePerfume || !topPerfume || basePerfume.id === topPerfume.id}
                className="ts-button flex-1"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                儲存做自訂食譜
              </button>
              {basePerfume && topPerfume && basePerfume.id !== topPerfume.id && (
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
