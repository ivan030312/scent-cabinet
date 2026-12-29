import { useMemo, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  LayoutGrid,
  List,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { WARDROBE_GAPS } from "../data/perfumes";
import {
  catalogEntryToPortrait,
  searchFragranticaCatalog,
} from "../lib/fragranticaCatalog";
import { fetchScentoPortrait, searchScentoPerfumes } from "../lib/scentoClient";
import { getPerfumeFlatNotes, getScentPalette } from "../lib/scentVisuals";
import type { BottleCategory, Perfume, Season, WearLogEntry } from "../types";
import { MainAccords } from "./MainAccords";
import { OlfactoryPyramid } from "./OlfactoryPyramid";
import { PerfumeFlacon } from "./PerfumeFlacon";
import { buildScannerProsCons, ProsConsCard } from "./ProsConsCard";
import { PublicQuickAddCard } from "./PublicQuickAddCard";

interface CabinetDirectoryProps {
  isPublic?: boolean;
  perfumes: Perfume[];
  selectedId: string | null;
  onSelectId: (id: string | null) => void;
  onUpdatePerfume: (id: string, patch: Partial<Perfume>) => void;
  onAddPerfume: (perfume: Perfume) => void;
  onDeletePerfume: (id: string) => void;
  onLoadStarters?: (starters: Perfume[]) => void;
  onOpenScanner?: () => void;
  wearLogs: WearLogEntry[];
  theme?: "light" | "dark";
}

const CATEGORY_LABELS: Record<BottleCategory, string> = {
  full: "正裝 / 隨身",
  planned: "預定日本 LV",
  decant: "分裝 Decant",
};

const SEASON_LABELS: Record<Season, string> = {
  spring: "春",
  summer: "夏",
  autumn: "秋",
  winter: "冬",
};

export function CabinetDirectory({
  isPublic = false,
  perfumes,
  selectedId,
  onSelectId,
  onUpdatePerfume,
  onAddPerfume,
  onDeletePerfume,
  onLoadStarters,
  onOpenScanner,
  wearLogs,
  theme = "light",
}: CabinetDirectoryProps) {
  const categoryLabels: Record<BottleCategory, string> = isPublic
    ? { full: "正裝 / 隨身", planned: "預定願望", decant: "分裝 Decant" }
    : CATEGORY_LABELS;

  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState<"all" | BottleCategory>("all");
  const [quickFilter, setQuickFilter] = useState<
    "none" | "gym" | "ward" | "interview" | "scento" | "winter"
  >("none");
  const [viewMode, setViewMode] = useState<"gallery" | "list">("gallery");
  const [showAddForm, setShowAddForm] = useState(false);
  const [sprayBurst, setSprayBurst] = useState<{ id: string; count: number }>({
    id: "",
    count: 0,
  });

  // Add Perfume form state
  const [newBrand, setNewBrand] = useState("");
  const [newName, setNewName] = useState("");
  const [newConc, setNewConc] = useState("EDP");
  const [newCat, setNewCat] = useState<BottleCategory>("full");
  const [newMl, setNewMl] = useState("50");
  const [newTop, setNewTop] = useState("");
  const [newHeart, setNewHeart] = useState("");
  const [newBase, setNewBase] = useState("");
  const [newFamily, setNewFamily] = useState("Wood & Root");
  const [newImagery, setNewImagery] = useState("");
  const [newScentoUrl, setNewScentoUrl] = useState<string | undefined>(undefined);
  const [newScentoVerified, setNewScentoVerified] = useState(false);
  const [newFragranticaId, setNewFragranticaId] = useState<string | undefined>(undefined);
  const [newImageUrl, setNewImageUrl] = useState<string | undefined>(undefined);
  const [newAccords, setNewAccords] = useState<string[] | undefined>(undefined);
  const [autofillLoading, setAutofillLoading] = useState(false);
  const [autofillMsg, setAutofillMsg] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return perfumes.filter((p) => {
      if (catFilter !== "all" && p.category !== catFilter) return false;
      if (quickFilter === "gym" && p.gymPolicy !== "pre_safe") return false;
      if (quickFilter === "ward" && p.wardPolicy !== "briefing_safe") return false;
      if (
        quickFilter === "interview" &&
        p.wardPolicy !== "interview" &&
        p.wardPolicy !== "briefing_safe"
      )
        return false;
      if (quickFilter === "scento" && !p.scentoVerified) return false;
      if (quickFilter === "winter" && !p.seasons.includes("winter")) return false;
      if (!q) return true;
      const haystack = [
        p.brand,
        p.name,
        p.scentoFamily,
        p.scentoSubfamily ?? "",
        p.imagery,
        p.remindsOf,
        ...p.pyramid.top,
        ...p.pyramid.heart,
        ...p.pyramid.base,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [perfumes, query, catFilter, quickFilter]);

  const totals = useMemo(() => {
    const shownRemaining = filtered.reduce((acc, p) => acc + p.remainingMl, 0);
    const totalRemaining = perfumes.reduce((acc, p) => acc + p.remainingMl, 0);
    const fullCount = perfumes.filter((p) => p.category === "full").length;
    const plannedCount = perfumes.filter((p) => p.category === "planned").length;
    const decantCount = perfumes.filter((p) => p.category === "decant").length;
    return {
      shownRemaining: Math.round(shownRemaining * 10) / 10,
      totalRemaining: Math.round(totalRemaining * 10) / 10,
      fullCount,
      plannedCount,
      decantCount,
    };
  }, [filtered, perfumes]);

  const familyDistribution = useMemo(() => {
    const counts = new Map<string, number>();
    perfumes.forEach((p) => {
      counts.set(p.scentoFamily, (counts.get(p.scentoFamily) ?? 0) + 1);
    });
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
  }, [perfumes]);

  const selectedPerfume = useMemo(
    () => filtered.find((p) => p.id === selectedId) ?? filtered[0] ?? null,
    [selectedId, filtered]
  );

  const selectedPalette = useMemo(
    () =>
      selectedPerfume
        ? getScentPalette(
            selectedPerfume.scentoFamily,
            getPerfumeFlatNotes(selectedPerfume),
            selectedPerfume.name
          )
        : null,
    [selectedPerfume]
  );

  const selectedProsCons = useMemo(() => {
    if (!selectedPerfume) return { pros: [], cons: [] };
    const hasCustomPros = Boolean(selectedPerfume.pros && selectedPerfume.pros.length > 0);
    const hasCustomCons = Boolean(selectedPerfume.cons && selectedPerfume.cons.length > 0);
    if (hasCustomPros && hasCustomCons) {
      return {
        pros: selectedPerfume.pros!,
        cons: selectedPerfume.cons!,
      };
    }
    const fallback = buildScannerProsCons({
      rating: selectedPerfume.fragranticaRef,
      accords: selectedPerfume.accords,
      notes: getPerfumeFlatNotes(selectedPerfume),
      family: selectedPerfume.scentoFamily,
      maxOverlapPct: 0,
    });
    return {
      pros: hasCustomPros ? selectedPerfume.pros! : fallback.pros,
      cons: hasCustomCons ? selectedPerfume.cons! : fallback.cons,
    };
  }, [selectedPerfume]);

  const isLowStock = (p: Perfume) =>
    p.category !== "planned" &&
    ((p.category === "decant" && p.remainingMl <= 3) ||
      p.remainingMl / Math.max(1, p.bottleMl) <= 0.2);

  const estimateSprays = (ml: number) => Math.max(0, Math.round(ml * 10));

  const selectedWearCount = useMemo(() => {
    if (!selectedPerfume) return 0;
    return wearLogs.filter((l) => l.perfumeIds.includes(selectedPerfume.id)).length;
  }, [wearLogs, selectedPerfume]);

  async function handleScentoAutofill() {
    const q = `${newBrand} ${newName}`.trim();
    if (!q) {
      setAutofillMsg("請先輸入品牌或香水名稱再自動搜尋。");
      return;
    }
    setAutofillLoading(true);
    setAutofillMsg(null);
    try {
      // Try 24,256 Fragrantica catalog first (covers LV, BDK, Nishane, Chanel, etc.)
      const fraHits = await searchFragranticaCatalog(q, 3).catch(() => []);
      if (fraHits.length > 0) {
        const p = catalogEntryToPortrait(fraHits[0]);
        setNewBrand(p.house || newBrand);
        setNewName(p.name || newName);
        setNewFamily(p.family || "Wood & Root");
        setNewTop(p.pyramid.top.join(", "));
        setNewHeart(p.pyramid.heart.join(", "));
        setNewBase(p.pyramid.base.join(", "));
        if (!newImagery && p.lede) {
          setNewImagery(p.lede);
        }
        setNewScentoUrl(p.fragranticaUrl);
        setNewScentoVerified(false);
        setNewFragranticaId(p.fragranticaId);
        setNewImageUrl(p.imageUrl);
        setNewAccords(p.accords && p.accords.length > 0 ? p.accords : undefined);
        setAutofillMsg(
          `已從 Fragrantica 24,256 庫填入「${p.house} – ${p.name}」${
            p.fragranticaRating ? `（${p.fragranticaRating.toFixed(2)}★）` : ""
          }。`
        );
        return;
      }

      const search = await searchScentoPerfumes(q);
      if (search.matches.length === 0) {
        setAutofillMsg("Fragrantica 同 Scento 庫暫未收錄呢支香，你可以直接手動填入香調。");
        return;
      }
      const first = search.matches[0];
      const portrait = await fetchScentoPortrait(first.id);
      setNewBrand(portrait.house || newBrand);
      setNewName(portrait.name || newName);
      if (portrait.concentration) {
        setNewConc(
          portrait.concentration.toLowerCase().includes("extrait")
            ? "Extrait"
            : portrait.concentration.toLowerCase().includes("toilette")
            ? "EDT"
            : "EDP"
        );
      }
      setNewFamily(portrait.family || "Wood & Root");
      setNewTop(portrait.pyramid.top.join(", "));
      setNewHeart(portrait.pyramid.heart.join(", "));
      setNewBase(portrait.pyramid.base.join(", "));
      if (!newImagery && portrait.character) {
        setNewImagery(portrait.character);
      }
      setNewScentoUrl(portrait.scentoUrl);
      setNewScentoVerified(true);
      setNewFragranticaId(undefined);
      setNewImageUrl(undefined);
      setNewAccords(undefined);
      setAutofillMsg(`已從 Scento 填入「${portrait.house} – ${portrait.name}」官方三調。`);
    } catch (err) {
      setAutofillMsg(
        err instanceof Error ? err.message : "暫時未能自動查詢，可先手動輸入。"
      );
    } finally {
      setAutofillLoading(false);
    }
  }

  function handleCreatePerfume(e: React.FormEvent) {
    e.preventDefault();
    if (!newBrand.trim() || !newName.trim()) {
      setFormError("請填寫品牌同香水名稱。");
      return;
    }
    const ml = Math.max(1, Number(newMl) || 50);
    const slug = `${newBrand}-${newName}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const splitNotes = (raw: string) =>
      raw
        .split(/[,，、]/)
        .map((s) => s.trim())
        .filter(Boolean);

    const created: Perfume = {
      id: `${slug || "custom"}-${Date.now().toString(36)}`,
      brand: newBrand.trim(),
      name: newName.trim(),
      concentration: newConc.trim() || "EDP",
      category: newCat,
      bottleMl: ml,
      remainingMl: ml,
      scentoFamily: newFamily,
      scentoUrl: newScentoUrl,
      scentoVerified: newScentoVerified,
      fragranticaId: newFragranticaId,
      imageUrl: newImageUrl,
      accords: newAccords && newAccords.length > 0 ? newAccords : undefined,
      pyramid: {
        top: splitNotes(newTop),
        heart: splitNotes(newHeart),
        base: splitNotes(newBase),
      },
      longevity: "5–7 小時",
      longevityHours: [5, 7],
      imagery: newImagery.trim() || "個人新增收藏",
      remindsOf: "待補充對比紀錄",
      seasons: ["spring", "autumn"],
      tempRangeC: [15, 28],
      occasions: ["campus", "cafe_date"],
      palettes: ["athletic_clean", "ivy_knit"],
      outfitFormula: "按香調配襯合適美式日常穿搭",
      sprayGuide: "2–3 噴（胸口 ＋ 頸側）",
      maxSprays: 3,
      gymPolicy: "post_only",
      wardPolicy: "avoid",
      personalNotes: "",
    };

    onAddPerfume(created);
    onSelectId(created.id);
    setShowAddForm(false);
    setNewBrand("");
    setNewName("");
    setNewTop("");
    setNewHeart("");
    setNewBase("");
    setNewImagery("");
    setNewScentoUrl(undefined);
    setNewScentoVerified(false);
    setNewFragranticaId(undefined);
    setNewImageUrl(undefined);
    setNewAccords(undefined);
    setAutofillMsg(null);
    setFormError(null);
  }

  const hasFilters = query.trim() !== "" || catFilter !== "all" || quickFilter !== "none";

  function adjustRemaining(p: Perfume, delta: number) {
    const next = Math.max(0, Math.min(p.bottleMl, Math.round((p.remainingMl + delta) * 10) / 10));
    onUpdatePerfume(p.id, { remainingMl: next });
    if (delta < 0 && p.remainingMl > 0) {
      setSprayBurst((prev) => ({
        id: p.id,
        count: prev.id === p.id ? prev.count + 1 : 1,
      }));
    }
  }

  return (
    <section className="flex flex-col gap-5 atelier-enter" aria-label="個人香水櫃管理">
      {/* Editorial Header & Reconciled Totals */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span
              className="inline-block h-[1px] w-5 shrink-0"
              style={{ backgroundColor: "var(--brass)" }}
              aria-hidden="true"
            />
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--ink-soft)]">
              {isPublic ? "Fragrance Archive" : "Atelier Cabinet"}
            </span>
          </div>
          <h1 className="atelier-display m-0 text-[clamp(1.7rem,1.35rem+1.1vw,2.35rem)] leading-[1.08] text-[var(--ink)]">
            {isPublic ? "我的香櫃目錄" : "個人香櫃目錄"}
          </h1>
          <p className="mt-1.5 mb-0 text-sm text-[var(--ink-muted)] tabular-nums">
            {isPublic
              ? `正裝 ${totals.fullCount} 支 · 預定 ${totals.plannedCount} 支 · 分裝 ${totals.decantCount} 支 · 總餘量 ${totals.totalRemaining} ml`
              : `正裝 ${totals.fullCount} 支 · 預定 LV ${totals.plannedCount} 支 · 分裝 ${totals.decantCount} 支 · 總餘量 ${totals.totalRemaining} ml（櫃評 8.9 → 9.1 / 10）`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className="ts-button !min-h-10 !px-4 !text-sm shrink-0"
        >
          {showAddForm ? (
            <>
              <X className="h-4 w-4" aria-hidden="true" />
              取消新增
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" aria-hidden="true" />
              新增香水
            </>
          )}
        </button>
      </div>

      {/* Add Perfume Form (elevated atelier panel) */}
      {showAddForm && (
        <form
          onSubmit={handleCreatePerfume}
          className="atelier-card-elevated atelier-enter rounded-[1.5rem] p-5 flex flex-col gap-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="atelier-kicker mb-0.5">Archive Entry</div>
              <h2 className="atelier-display m-0 text-2xl text-[var(--ink)]">
                新增香水到香櫃
              </h2>
            </div>
            <button
              type="button"
              onClick={handleScentoAutofill}
              disabled={autofillLoading}
              className="ts-button-secondary !min-h-9 !px-3.5 !text-xs"
            >
              <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
              {autofillLoading ? "查詢三調中…" : "用 Fragrantica 庫自動填入三調"}
            </button>
          </div>
          {autofillMsg && (
            <p className="m-0 text-xs text-[var(--accent)]">{autofillMsg}</p>
          )}
          {formError && (
            <p className="m-0 text-xs text-[var(--danger-ink)]">{formError}</p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
            <label className="flex flex-col gap-1 min-w-0">
              <span className="text-xs text-[var(--ink-muted)]">品牌 *</span>
              <input
                type="text"
                value={newBrand}
                onChange={(e) => setNewBrand(e.target.value)}
                placeholder="例如 Diptyque"
                className="w-full rounded-lg border border-[var(--edge-strong)] bg-[var(--paper)] px-3 py-2 text-[var(--ink)] placeholder:text-[var(--ink-soft)]"
              />
            </label>
            <label className="flex flex-col gap-1 min-w-0">
              <span className="text-xs text-[var(--ink-muted)]">香水名稱 *</span>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="例如 Tam Dao"
                className="w-full rounded-lg border border-[var(--edge-strong)] bg-[var(--paper)] px-3 py-2 text-[var(--ink)] placeholder:text-[var(--ink-soft)]"
              />
            </label>
            <div className="grid grid-cols-3 gap-2">
              <label className="flex flex-col gap-1 min-w-0">
                <span className="text-xs text-[var(--ink-muted)]">濃度</span>
                <input
                  type="text"
                  value={newConc}
                  onChange={(e) => setNewConc(e.target.value)}
                  className="w-full rounded-lg border border-[var(--edge-strong)] bg-[var(--paper)] px-2.5 py-2 text-[var(--ink)]"
                />
              </label>
              <label className="flex flex-col gap-1 min-w-0">
                <span className="text-xs text-[var(--ink-muted)]">容量 ml</span>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={newMl}
                  onChange={(e) => setNewMl(e.target.value)}
                  className="w-full rounded-lg border border-[var(--edge-strong)] bg-[var(--paper)] px-2.5 py-2 tabular-nums text-[var(--ink)]"
                />
              </label>
              <label className="flex flex-col gap-1 min-w-0">
                <span className="text-xs text-[var(--ink-muted)]">分類</span>
                <select
                  value={newCat}
                  onChange={(e) => setNewCat(e.target.value as BottleCategory)}
                  className="w-full rounded-lg border border-[var(--edge-strong)] bg-[var(--paper)] px-2 py-2 text-[var(--ink)]"
                >
                  <option value="full">正裝</option>
                  <option value="decant">分裝</option>
                  <option value="planned">預定</option>
                </select>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
            <label className="flex flex-col gap-1 min-w-0">
              <span className="text-xs text-[var(--ink-muted)]">前調（逗號分隔）</span>
              <input
                type="text"
                value={newTop}
                onChange={(e) => setNewTop(e.target.value)}
                placeholder="Bergamot, Cypress"
                className="w-full rounded-lg border border-[var(--edge-strong)] bg-[var(--paper)] px-3 py-2 text-[var(--ink)] placeholder:text-[var(--ink-soft)]"
              />
            </label>
            <label className="flex flex-col gap-1 min-w-0">
              <span className="text-xs text-[var(--ink-muted)]">中調</span>
              <input
                type="text"
                value={newHeart}
                onChange={(e) => setNewHeart(e.target.value)}
                placeholder="Sandalwood, Cedar"
                className="w-full rounded-lg border border-[var(--edge-strong)] bg-[var(--paper)] px-3 py-2 text-[var(--ink)] placeholder:text-[var(--ink-soft)]"
              />
            </label>
            <label className="flex flex-col gap-1 min-w-0">
              <span className="text-xs text-[var(--ink-muted)]">基調</span>
              <input
                type="text"
                value={newBase}
                onChange={(e) => setNewBase(e.target.value)}
                placeholder="White Musk, Amber"
                className="w-full rounded-lg border border-[var(--edge-strong)] bg-[var(--paper)] px-3 py-2 text-[var(--ink)] placeholder:text-[var(--ink-soft)]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <label className="flex flex-col gap-1 min-w-0">
              <span className="text-xs text-[var(--ink-muted)]">Scento 家族</span>
              <input
                type="text"
                value={newFamily}
                onChange={(e) => setNewFamily(e.target.value)}
                className="w-full rounded-lg border border-[var(--edge-strong)] bg-[var(--paper)] px-3 py-2 text-[var(--ink)]"
              />
            </label>
            <label className="flex flex-col gap-1 min-w-0">
              <span className="text-xs text-[var(--ink-muted)]">氣味畫面／短評</span>
              <input
                type="text"
                value={newImagery}
                onChange={(e) => setNewImagery(e.target.value)}
                placeholder="例如：乾燥安靜嘅寺廟檀木，零甜味"
                className="w-full rounded-lg border border-[var(--edge-strong)] bg-[var(--paper)] px-3 py-2 text-[var(--ink)] placeholder:text-[var(--ink-soft)]"
              />
            </label>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="ts-button-secondary"
            >
              取消
            </button>
            <button type="submit" className="ts-button">
              加入香櫃
            </button>
          </div>
        </form>
      )}

      {/* Search, Filters & Gallery/List View Switcher */}
      <div className="atelier-card rounded-2xl p-3.5 sm:p-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[12rem] w-full sm:w-auto">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-soft)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜尋品牌、香名或香調（例如 tea、fig、neroli、mint、oud）"
              aria-label="搜尋香櫃"
              className="w-full rounded-lg border border-[var(--edge-strong)] bg-[var(--paper)] py-2 pl-9 pr-3 text-sm text-[var(--ink)] placeholder:text-[var(--ink-soft)]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-between md:justify-end">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="分類篩選">
              {(
                [
                  ["all", `全部 ${perfumes.length}`],
                  ["full", `正裝 ${totals.fullCount}`],
                  ["planned", `${isPublic ? "預定" : "預定 LV"} ${totals.plannedCount}`],
                  ["decant", `分裝 ${totals.decantCount}`],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setCatFilter(key)}
                  aria-pressed={catFilter === key}
                  className={`rounded-lg border px-2.5 sm:px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                    catFilter === key
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--ink)]"
                      : "border-[var(--edge)] bg-[var(--surface)] text-[var(--ink-muted)] hover:border-[var(--edge-strong)] hover:text-[var(--ink)]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Gallery Shelf vs List Index Switcher */}
            <div
              className="atelier-inset inline-flex items-center rounded-lg p-0.5 shrink-0"
              role="group"
              aria-label="檢視模式"
            >
              <button
                type="button"
                onClick={() => setViewMode("gallery")}
                aria-pressed={viewMode === "gallery"}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer transition-all ${
                  viewMode === "gallery"
                    ? "bg-[var(--surface)] text-[var(--ink)] shadow-sm ring-1 ring-[var(--edge)]"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                <span>陳列架</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                aria-pressed={viewMode === "list"}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer transition-all ${
                  viewMode === "list"
                    ? "bg-[var(--surface)] text-[var(--ink)] shadow-sm ring-1 ring-[var(--edge)]"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                <List className="h-3.5 w-3.5" aria-hidden="true" />
                <span>列表</span>
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-0.5 border-t border-[var(--edge)]">
          <div className="flex flex-wrap items-center gap-1.5 pt-2">
            {(
              [
                ["none", "不限場合"],
                ["gym", isPublic ? "運動前安全" : "Gym 操前安全"],
                ["ward", isPublic ? "貼膚安全" : "非病房安全"],
                ["interview", "見工 / 面試"],
                ["winter", "秋冬適用"],
                ...(isPublic ? [] : ([["scento", "Scento 實測驗證"]] as const)),
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setQuickFilter(key)}
                aria-pressed={quickFilter === key}
                className={`rounded-md px-2.5 py-1 cursor-pointer transition-colors ${
                  quickFilter === key
                    ? "bg-[var(--accent)] text-[var(--accent-ink)] font-medium"
                    : "bg-[var(--surface-subtle)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 pt-2 text-[var(--ink-soft)] tabular-nums">
            <span>
              顯示 {filtered.length} / {perfumes.length} 支（餘 {totals.shownRemaining} ml）
            </span>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setCatFilter("all");
                  setQuickFilter("none");
                }}
                className="text-[var(--accent)] font-medium underline cursor-pointer"
              >
                重設篩選
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Empty state onboarding for public mode */}
      {isPublic && perfumes.length === 0 && onLoadStarters ? (
        <PublicQuickAddCard
          onAddPerfume={(p) => {
            onAddPerfume(p);
            onSelectId(p.id);
          }}
          onLoadStarters={onLoadStarters}
          onJumpToScanner={onOpenScanner}
        />
      ) : (
        /* Main Directory + Sticky Atelier Inspector split */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Illuminated Boutique Gallery Shelf OR Refined List View */}
          <div
            className={`lg:col-span-5 min-w-0 ${
              selectedId ? "hidden lg:block" : "block"
            }`}
          >
            {filtered.length === 0 ? (
              <div className="atelier-card rounded-2xl p-8 text-center text-sm text-[var(--ink-muted)]">
                搵唔到符合條件嘅香水。
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      setCatFilter("all");
                      setQuickFilter("none");
                    }}
                    className="ts-button-secondary"
                  >
                    清除篩選重試
                  </button>
                </div>
              </div>
            ) : viewMode === "gallery" ? (
              <div
                className="grid grid-cols-2 min-[480px]:grid-cols-3 lg:grid-cols-2 gap-3"
                aria-label="香水陳列架"
              >
                {filtered.map((p) => {
                  const isSelected = selectedPerfume?.id === p.id;
                  const low = isLowStock(p);
                  const pct = Math.min(
                    100,
                    Math.round((p.remainingMl / Math.max(1, p.bottleMl)) * 100)
                  );
                  const palette = getScentPalette(
                    p.scentoFamily,
                    getPerfumeFlatNotes(p),
                    p.name
                  );
                  const aura = theme === "dark" ? palette.auraDark : palette.auraLight;
                  const selectedTint =
                    theme === "dark" ? palette.accentTintDark : palette.accentTintLight;

                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onSelectId(p.id)}
                      aria-current={isSelected ? "true" : undefined}
                      className="atelier-shelf-tile w-full min-w-0 text-center text-[var(--ink)]"
                    >
                      {/* Whisper-soft top scent-family gallery backlight */}
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300"
                        style={{
                          background: isSelected
                            ? `radial-gradient(circle at 50% 24%, ${aura} 0%, ${selectedTint} 44%, transparent 78%)`
                            : `radial-gradient(circle at 50% 24%, ${aura} 0%, transparent 66%)`,
                        }}
                      />

                      {/* Subtle top status indicator (Planned or Low Stock) */}
                      {p.category === "planned" && (
                        <span
                          className="absolute top-2.5 right-2.5 z-[3] rounded-full border border-[var(--warn-edge)] px-1.5 py-0.5 text-[10px] font-medium leading-none"
                          style={{
                            backgroundColor: "var(--warn-bg)",
                            color: "var(--warn-ink)",
                          }}
                        >
                          預定
                        </span>
                      )}
                      {low && (
                        <span
                          className="absolute top-2.5 right-2.5 z-[3] inline-flex items-center gap-1 rounded-full border border-[var(--warn-edge)] px-1.5 py-0.5 text-[10px] font-medium leading-none"
                          style={{
                            backgroundColor: "var(--warn-bg)",
                            color: "var(--warn-ink)",
                          }}
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: "var(--warn-ink)" }}
                            aria-hidden="true"
                          />
                          偏低
                        </span>
                      )}

                      {/* Sculpted Flacon sitting flush on the architectural shelf plank */}
                      <div className="relative z-[2] pt-1 flex items-end justify-center">
                        <PerfumeFlacon
                          brand={p.brand}
                          name={p.name}
                          concentration={p.concentration}
                          family={p.scentoFamily}
                          notes={getPerfumeFlatNotes(p)}
                          category={p.category}
                          bottleMl={p.bottleMl}
                          remainingMl={p.remainingMl}
                          imageUrl={p.imageUrl}
                          fragranticaId={p.fragranticaId}
                          size="sm"
                        />
                      </div>
                      <div
                        className="atelier-shelf-plank relative z-[1] -mt-0.5 mb-1.5"
                        aria-hidden="true"
                      />
                      <div
                        className="relative z-[2] mb-2 h-1 w-4/5 overflow-hidden rounded-full bg-[var(--surface-subtle)]"
                        aria-hidden="true"
                      >
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: low ? "var(--warn-ink)" : palette.dotColor,
                            opacity: p.category === "planned" ? 0.45 : 0.9,
                          }}
                        />
                      </div>

                      {/* Brand subtitle & crisp 2-line perfume name */}
                      <div className="relative z-[2] w-full min-w-0 flex flex-col items-center">
                        <span className="w-full truncate text-[10.5px] font-medium uppercase tracking-[0.09em] text-[var(--ink-soft)]">
                          {p.brand}
                        </span>
                        <span className="atelier-display mt-0.5 w-full line-clamp-2 min-h-[2.35rem] text-[0.98rem] leading-[1.18] text-[var(--ink)] break-words">
                          {p.name}
                        </span>
                        <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 text-[11px] text-[var(--ink-muted)] tabular-nums">
                          <span
                            className="h-1.5 w-1.5 rounded-full shrink-0"
                            style={{
                              backgroundColor: low ? "var(--warn-ink)" : palette.dotColor,
                            }}
                            aria-hidden="true"
                          />
                          <span className={low ? "font-medium text-[var(--warn-ink)]" : "font-medium text-[var(--ink)]"}>
                            {p.remainingMl} ml
                          </span>
                          <span className="text-[var(--ink-soft)]">
                            ~{estimateSprays(p.remainingMl)} 噴
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              /* Refined List Index with miniature PerfumeFlacon */
              <div className="flex flex-col gap-2.5" aria-label="香水列表">
                {filtered.map((p) => {
                  const isSelected = selectedPerfume?.id === p.id;
                  const low = isLowStock(p);
                  const pct = Math.min(
                    100,
                    Math.round((p.remainingMl / Math.max(1, p.bottleMl)) * 100)
                  );
                  const palette = getScentPalette(
                    p.scentoFamily,
                    getPerfumeFlatNotes(p),
                    p.name
                  );
                  const selectedTint =
                    theme === "dark" ? palette.accentTintDark : palette.accentTintLight;

                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onSelectId(p.id)}
                      aria-current={isSelected ? "true" : undefined}
                      className={`atelier-card w-full rounded-2xl px-3 py-2.5 text-left text-[var(--ink)] cursor-pointer flex items-center gap-3 transition-colors ${
                        isSelected
                          ? "border-[var(--accent)]"
                          : "hover:border-[var(--edge-strong)]"
                      }`}
                      style={
                        isSelected
                          ? {
                              backgroundColor: "var(--surface)",
                              backgroundImage: `linear-gradient(120deg, ${selectedTint} 0%, transparent 65%)`,
                              boxShadow: "0 0 0 1px var(--accent), var(--card-shadow)",
                            }
                          : undefined
                      }
                    >
                      <div className="shrink-0 flex items-center justify-center rounded-xl px-1 py-0.5 atelier-inset">
                        <PerfumeFlacon
                          brand={p.brand}
                          name={p.name}
                          concentration={p.concentration}
                          family={p.scentoFamily}
                          notes={getPerfumeFlatNotes(p)}
                          category={p.category}
                          bottleMl={p.bottleMl}
                          remainingMl={p.remainingMl}
                          imageUrl={p.imageUrl}
                          fragranticaId={p.fragranticaId}
                          size="xs"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-[11px] text-[var(--ink-soft)] truncate">
                              {p.brand} · {categoryLabels[p.category]}
                            </div>
                            <div className="atelier-display mt-0.5 text-[1.04rem] leading-snug text-[var(--ink)] truncate">
                              {p.name}
                            </div>
                          </div>
                          <div className="text-right shrink-0 tabular-nums">
                            <div
                              className={`text-sm font-semibold ${
                                low ? "text-[var(--warn-ink)]" : "text-[var(--ink)]"
                              }`}
                            >
                              {p.remainingMl} ml
                            </div>
                            <div className="text-[10.5px] text-[var(--ink-soft)]">
                              約 {estimateSprays(p.remainingMl)} 噴 · {p.concentration}
                            </div>
                          </div>
                        </div>

                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: low ? "var(--warn-ink)" : palette.dotColor,
                              opacity: p.category === "planned" ? 0.45 : 0.9,
                            }}
                          />
                        </div>

                        <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-[var(--ink-muted)]">
                          <span className="inline-flex items-center gap-1.5 truncate">
                            <span
                              className="h-1.5 w-1.5 rounded-full shrink-0"
                              style={{
                                backgroundColor: low ? "var(--warn-ink)" : palette.dotColor,
                              }}
                              aria-hidden="true"
                            />
                            {low && (
                              <span className="font-medium text-[var(--warn-ink)]">
                                餘量偏低 ·
                              </span>
                            )}
                            <span className="truncate">{p.scentoFamily}</span>
                          </span>
                          <span className="shrink-0 tabular-nums text-[var(--ink-soft)]">
                            {p.longevity}
                            {p.scentoVerified ? " · Scento" : ""}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Sticky Atelier Inspector (Edit beside Effect) */}
          <div
            className={`lg:col-span-7 lg:sticky lg:top-20 min-w-0 ${
              selectedId ? "block" : "hidden lg:block"
            }`}
          >
            {selectedPerfume && selectedPalette ? (
              <article className="atelier-card-elevated relative overflow-hidden rounded-[1.5rem] p-5 sm:p-6 flex flex-col gap-5 text-[var(--ink)]">
                {/* Whisper-soft ambient scent-family aura bathing the top half */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[340px]"
                  style={{
                    background: `radial-gradient(ellipse 85% 70% at 18% 14%, ${
                      theme === "dark"
                        ? selectedPalette.auraDark
                        : selectedPalette.auraLight
                    } 0%, transparent 72%)`,
                  }}
                />

                {/* Mobile back link */}
                <div className="relative z-[1] flex items-center justify-between lg:hidden">
                  <button
                    type="button"
                    onClick={() => onSelectId(null)}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent)] cursor-pointer"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    返回{viewMode === "gallery" ? "陳列架" : "香櫃列表"}（{filtered.length} 支）
                  </button>
                </div>

                {/* Atelier Hero Header: Large Sculpted Flacon on Plinth + Editorial Identity */}
                <div className="relative z-[1] flex flex-col sm:flex-row items-center sm:items-stretch gap-5">
                  {/* Travertine / Walnut Plinth Stage */}
                  <div
                    className="relative shrink-0 w-full sm:w-[164px] rounded-2xl border border-[var(--edge)] bg-[var(--surface-subtle)] px-5 pt-5 pb-4 flex flex-col items-center justify-end overflow-hidden"
                    style={{
                      backgroundImage: `radial-gradient(circle at 50% 42%, ${
                        theme === "dark"
                          ? selectedPalette.auraDark
                          : selectedPalette.auraLight
                      } 0%, transparent 70%)`,
                    }}
                  >
                    <div className="relative z-[2] flex items-end justify-center">
                      <PerfumeFlacon
                        brand={selectedPerfume.brand}
                        name={selectedPerfume.name}
                        concentration={selectedPerfume.concentration}
                        family={selectedPerfume.scentoFamily}
                        notes={getPerfumeFlatNotes(selectedPerfume)}
                        category={selectedPerfume.category}
                        bottleMl={selectedPerfume.bottleMl}
                        remainingMl={selectedPerfume.remainingMl}
                        imageUrl={selectedPerfume.imageUrl}
                        fragranticaId={selectedPerfume.fragranticaId}
                        size="lg"
                        sprayBurstKey={
                          sprayBurst.id === selectedPerfume.id ? sprayBurst.count : 0
                        }
                      />
                    </div>
                    <div
                      className="atelier-shelf-plank relative z-[1] -mt-0.5 !w-[88%]"
                      aria-hidden="true"
                    />
                    <div className="mt-2.5 flex items-center gap-1.5 text-[10.5px] font-medium tracking-[0.08em] uppercase text-[var(--ink-soft)] tabular-nums">
                      <span
                        className="h-1.5 w-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: selectedPalette.dotColor }}
                        aria-hidden="true"
                      />
                      <span>{selectedPalette.labelZh}</span>
                    </div>
                  </div>

                  {/* Perfume Editorial Title & Metadata */}
                  <div className="min-w-0 flex-1 w-full flex flex-col justify-between gap-3 text-center sm:text-left">
                    <div>
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-2 gap-y-1">
                        <span className="atelier-kicker">{selectedPerfume.brand}</span>
                        <span className="text-[11px] text-[var(--ink-soft)]">
                          · {selectedPerfume.concentration} · {selectedPerfume.scentoFamily}
                          {selectedPerfume.scentoSubfamily
                            ? ` / ${selectedPerfume.scentoSubfamily}`
                            : ""}
                        </span>
                      </div>

                      <h2 className="atelier-display mt-1.5 mb-0 text-[clamp(1.75rem,1.4rem+1vw,2.45rem)] leading-[1.08] text-[var(--ink)] break-words">
                        {selectedPerfume.name}
                      </h2>

                      <p className="mt-2 mb-0 text-sm leading-relaxed text-[var(--ink-muted)]">
                        {selectedPerfume.imagery}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1.5 pt-3 border-t border-[var(--edge)] text-xs tabular-nums text-[var(--ink-muted)]">
                      {selectedPerfume.fragranticaRef ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-[var(--ink)]">
                          <Star
                            className="h-3.5 w-3.5 fill-current shrink-0"
                            style={{ color: "var(--brass)" }}
                            aria-hidden="true"
                          />
                          Fragrantica ~{selectedPerfume.fragranticaRef.toFixed(2)}
                        </span>
                      ) : (
                        <span className="font-medium text-[var(--ink)]">
                          {selectedPerfume.originNote ?? "小眾香"}
                        </span>
                      )}
                      <span>留香 {selectedPerfume.longevity}</span>
                      <span>
                        季節：
                        {selectedPerfume.seasons
                          .map((s) => SEASON_LABELS[s])
                          .join(" / ")}
                        （{selectedPerfume.tempRangeC[0]}–{selectedPerfume.tempRangeC[1]}°C）
                      </span>
                    </div>
                  </div>
                </div>

                {/* Fragrantica-style Main Accords */}
                {selectedPerfume.accords && selectedPerfume.accords.length > 0 && (
                  <div className="relative z-[1]">
                    <MainAccords accords={selectedPerfume.accords} />
                  </div>
                )}

                {/* Planned LV convert banner */}
                {selectedPerfume.category === "planned" && (
                  <div
                    className="relative z-[1] flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm"
                    style={{
                      backgroundColor: "var(--warn-bg)",
                      borderColor: "var(--warn-edge)",
                      color: "var(--warn-ink)",
                    }}
                  >
                    <div>
                      <div className="font-semibold">預定入手項目</div>
                      <div className="text-xs opacity-90">
                        {selectedPerfume.plannedMeta ??
                          "買到並分裝完成後，可一鍵轉為正式收藏。"}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdatePerfume(selectedPerfume.id, {
                          category: "full",
                          plannedMeta: undefined,
                        })
                      }
                      className="ts-button !min-h-9 !px-3.5 !text-xs shrink-0"
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      {isPublic ? "已買到！轉為正式收藏" : "日本買咗！轉為已入手"}
                    </button>
                  </div>
                )}

                {/* Tactile Live Remaining ML Editor (visibly animates the large PerfumeFlacon above) */}
                <div className="relative z-[1] atelier-inset rounded-2xl p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <span className="text-xs text-[var(--ink-soft)]">目前餘量追蹤</span>
                      <div className="mt-0.5 text-xl font-semibold text-[var(--ink)] tabular-nums">
                        {selectedPerfume.remainingMl} ml{" "}
                        <span className="text-sm font-normal text-[var(--ink-muted)]">
                          / {selectedPerfume.bottleMl} ml（約{" "}
                          {estimateSprays(selectedPerfume.remainingMl)} 噴 ·{" "}
                          {Math.round(
                            (selectedPerfume.remainingMl /
                              Math.max(1, selectedPerfume.bottleMl)) *
                              100
                          )}
                          %）
                        </span>
                      </div>
                      {isLowStock(selectedPerfume) && (
                        <p className="mt-1 mb-0 text-xs font-medium text-[var(--warn-ink)]">
                          餘量偏低（約 {estimateSprays(selectedPerfume.remainingMl)} 噴）— 建議留待
                          {isPublic ? "重要約會或正式場合" : " Grad Din／重要約會"}
                          先噴，或考慮補買分裝／升級正裝。
                        </p>
                      )}
                    </div>
                    <span className="text-xs text-[var(--ink-soft)] tabular-nums">
                      已記錄穿香 {selectedWearCount} 次
                    </span>
                  </div>

                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[var(--surface)] border border-[var(--edge)]">
                    <div
                      className="h-full rounded-full transition-all duration-500 ease-out"
                      style={{
                        width: `${Math.min(
                          100,
                          (selectedPerfume.remainingMl /
                            Math.max(1, selectedPerfume.bottleMl)) *
                            100
                        )}%`,
                        backgroundColor: isLowStock(selectedPerfume)
                          ? "var(--warn-ink)"
                          : selectedPalette.dotColor,
                      }}
                    />
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => adjustRemaining(selectedPerfume, -0.3)}
                      className="ts-button-secondary !min-h-8 !px-3 !text-xs tabular-nums"
                    >
                      -0.3 ml（3 噴）
                    </button>
                    <button
                      type="button"
                      onClick={() => adjustRemaining(selectedPerfume, -1)}
                      className="ts-button-secondary !min-h-8 !px-3 !text-xs tabular-nums"
                    >
                      -1 ml
                    </button>
                    <button
                      type="button"
                      onClick={() => adjustRemaining(selectedPerfume, 1)}
                      className="ts-button-secondary !min-h-8 !px-3 !text-xs tabular-nums"
                    >
                      +1 ml
                    </button>
                    <label className="sm:ml-auto inline-flex items-center gap-1.5 text-xs text-[var(--ink-muted)]">
                      <span>實數</span>
                      <input
                        type="number"
                        step="0.5"
                        min={0}
                        max={selectedPerfume.bottleMl}
                        value={selectedPerfume.remainingMl}
                        onChange={(e) => {
                          const val = Math.max(
                            0,
                            Math.min(selectedPerfume.bottleMl, Number(e.target.value) || 0)
                          );
                          onUpdatePerfume(selectedPerfume.id, { remainingMl: val });
                        }}
                        className="w-16 rounded-md border border-[var(--edge-strong)] bg-[var(--surface)] px-2 py-1 text-right tabular-nums text-[var(--ink)]"
                      />
                      <span>ml</span>
                    </label>
                  </div>

                  {selectedPerfume.sizeUnconfirmed && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--edge)] pt-2.5 text-xs text-[var(--warn-ink)]">
                      <span>此支容量尚未核實，可直接點選實際瓶身容量：</span>
                      {[30, 50, 75, 100].map((size) => (
                        <button
                          key={size}
                          type="button"
                          onClick={() =>
                            onUpdatePerfume(selectedPerfume.id, {
                              bottleMl: size,
                              remainingMl: Math.min(selectedPerfume.remainingMl, size),
                              sizeUnconfirmed: false,
                            })
                          }
                          className="rounded-md border border-[var(--warn-edge)] bg-[var(--surface)] px-2 py-0.5 text-[var(--ink)] hover:border-[var(--accent)] cursor-pointer tabular-nums"
                        >
                          {size}ml
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Tiered Visual Olfactory Pyramid */}
                <div className="relative z-[1]">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div>
                      <h3 className="atelier-display m-0 text-xl text-[var(--ink)]">
                        三調香材金字塔
                      </h3>
                    </div>
                    {selectedPerfume.scentoVerified && selectedPerfume.scentoUrl ? (
                      <a
                        href={selectedPerfume.scentoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
                      >
                        Scento 官方驗證 · scento.com
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="text-xs text-[var(--ink-soft)]">
                        品牌官方／Fragrantica 參考
                      </span>
                    )}
                  </div>

                  <OlfactoryPyramid
                    pyramid={selectedPerfume.pyramid}
                    family={selectedPerfume.scentoFamily}
                    name={selectedPerfume.name}
                  />
                </div>

                {/* Fragrantica-style Pros & Watch-outs */}
                <div className="relative z-[1]">
                  <ProsConsCard
                    pros={selectedProsCons.pros}
                    cons={selectedProsCons.cons}
                  />
                </div>

                {/* Styling, Imagery, Etiquette */}
                <dl className="relative z-[1] m-0 grid gap-3.5 border-t border-[var(--edge)] pt-4 text-sm">
                  <div>
                    <dt className="text-xs font-medium text-[var(--ink-soft)]">
                      似啲咩／參考比較
                    </dt>
                    <dd className="m-0 mt-0.5 text-[var(--ink)] leading-relaxed">
                      {selectedPerfume.remindsOf}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-[var(--ink-soft)]">
                      {isPublic ? "建議穿搭風格" : "最佳 173cm 美式穿搭"}
                    </dt>
                    <dd className="m-0 mt-0.5 text-[var(--ink)] leading-relaxed">
                      {selectedPerfume.outfitFormula}
                    </dd>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <dt className="text-xs font-medium text-[var(--ink-soft)]">
                        建議噴法
                      </dt>
                      <dd className="m-0 mt-0.5 text-[var(--ink)] leading-relaxed">
                        {selectedPerfume.sprayGuide}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-[var(--ink-soft)]">
                        {isPublic ? "運動與密閉場合禮儀" : "實習與 Gym 禮儀"}
                      </dt>
                      <dd className="m-0 mt-0.5 text-[var(--ink)] leading-relaxed">
                        {selectedPerfume.gymPolicy === "pre_safe"
                          ? isPublic
                            ? "運動前安全"
                            : "Gym 操前安全"
                          : selectedPerfume.gymPolicy === "post_only"
                          ? isPublic
                            ? "只適合運動後沖涼"
                            : "只適合 Gym 後沖涼"
                          : "避開運動／Gym"}
                        {" · "}
                        {selectedPerfume.wardPolicy === "briefing_safe"
                          ? isPublic
                            ? "極輕貼膚安全"
                            : "非病人簡報安全"
                          : selectedPerfume.wardPolicy === "interview"
                          ? isPublic
                            ? "面試 / 職場首選"
                            : "HA 面試首選"
                          : selectedPerfume.wardPolicy === "post_shift"
                          ? "放工減壓專用"
                          : isPublic
                          ? "避開敏感無香場合"
                          : "避開醫院病房"}
                      </dd>
                    </div>
                  </div>
                </dl>

                {/* Personal notes editor */}
                <label className="relative z-[1] flex flex-col gap-1.5 text-sm">
                  <span className="text-xs font-medium text-[var(--ink-soft)]">
                    個人筆記（自動儲存在此裝置）
                  </span>
                  <textarea
                    rows={2}
                    value={selectedPerfume.personalNotes ?? ""}
                    onChange={(e) =>
                      onUpdatePerfume(selectedPerfume.id, {
                        personalNotes: e.target.value,
                      })
                    }
                    placeholder="記低實測留香、入手價、批次或配搭心得…"
                    className="w-full rounded-xl border border-[var(--edge-strong)] bg-[var(--paper)] p-3 text-sm text-[var(--ink)] placeholder:text-[var(--ink-soft)]"
                  />
                </label>

                {/* Footer actions */}
                <div className="relative z-[1] flex flex-wrap items-center justify-between gap-3 border-t border-[var(--edge)] pt-3.5 text-xs">
                  <label className="inline-flex items-center gap-2 text-[var(--ink-muted)]">
                    <span>狀態分類</span>
                    <select
                      value={selectedPerfume.category}
                      onChange={(e) =>
                        onUpdatePerfume(selectedPerfume.id, {
                          category: e.target.value as BottleCategory,
                        })
                      }
                      className="rounded-lg border border-[var(--edge-strong)] bg-[var(--paper)] px-2.5 py-1.5 text-[var(--ink)]"
                    >
                      <option value="full">正裝 / 隨身</option>
                      <option value="planned">預定入手</option>
                      <option value="decant">分裝 Decant</option>
                    </select>
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      if (
                        window.confirm(
                          `確定由香櫃移除「${selectedPerfume.brand} – ${selectedPerfume.name}」？（可隨時喺備份重設）`
                        )
                      ) {
                        onDeletePerfume(selectedPerfume.id);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 font-medium text-[var(--danger-ink)] hover:underline cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    移除呢支香
                  </button>
                </div>
              </article>
            ) : null}
          </div>
        </div>
      )}

      {/* Wardrobe Balance & Gaps Reference Strip */}
      {perfumes.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="atelier-card rounded-2xl p-5">
            <div className="atelier-kicker mb-0.5">Olfactory Balance</div>
            <h3 className="atelier-display m-0 mb-3 text-xl text-[var(--ink)]">
              香調家族分佈
            </h3>
            <div className="flex flex-col gap-2.5">
              {familyDistribution.map(([fam, count]) => {
                const famPalette = getScentPalette(fam);
                return (
                  <div key={fam} className="flex items-center gap-3 text-xs">
                    <span className="inline-flex items-center gap-2 w-32 shrink-0 text-[var(--ink-muted)] truncate">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0 ring-1 ring-[var(--edge)]"
                        style={{ backgroundColor: famPalette.dotColor }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{fam}</span>
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.round((count / Math.max(1, perfumes.length)) * 100)}%`,
                          backgroundColor: famPalette.dotColor,
                        }}
                      />
                    </div>
                    <span className="w-10 text-right tabular-nums text-[var(--ink)] font-semibold">
                      {count} 支
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="atelier-card rounded-2xl p-5">
            <div className="atelier-kicker mb-0.5">
              {isPublic ? "Seasonal Equilibrium" : "Curator Gaps"}
            </div>
            <h3 className="atelier-display m-0 mb-3 text-xl text-[var(--ink)]">
              {isPublic ? "香櫃季節與風格平衡提示" : "真正剩餘空缺（日後擴充先睇呢兩類）"}
            </h3>
            {isPublic ? (
              <div className="flex flex-col gap-2.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                <div>
                  春夏清爽（春／夏適用）：
                  <strong className="text-[var(--ink)] tabular-nums">
                    {" "}
                    {
                      perfumes.filter(
                        (p) =>
                          p.seasons.includes("summer") || p.seasons.includes("spring")
                      ).length
                    }{" "}
                    支
                  </strong>
                  {" · "}秋冬暖調（秋／冬適用）：
                  <strong className="text-[var(--ink)] tabular-nums">
                    {" "}
                    {
                      perfumes.filter(
                        (p) =>
                          p.seasons.includes("winter") || p.seasons.includes("autumn")
                      ).length
                    }{" "}
                    支
                  </strong>
                </div>
                <p className="m-0">
                  {perfumes.length < 3
                    ? "加入 3 支以上後，去「買前防撞味」搜 24,256 支 Fragrantica 香水時就會自動幫你計重疊度同補位建議。"
                    : "下次打算買新香前，可以直接去「買前防撞味」輸入香名，即掃有冇同你現有香櫃撞味。"}
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {WARDROBE_GAPS.map((gap) => (
                  <div
                    key={gap.id}
                    className="text-xs leading-relaxed border-l-2 pl-3"
                    style={{ borderColor: "var(--brass)" }}
                  >
                    <div className="font-semibold text-[var(--ink)]">{gap.title}</div>
                    <div className="text-[var(--ink-muted)] mt-0.5">{gap.detail}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
