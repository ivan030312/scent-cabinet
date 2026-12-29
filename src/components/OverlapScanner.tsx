import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Plane,
  Plus,
  Scale,
  Search,
  ShieldAlert,
} from "lucide-react";
import { HK_SHOP_BENCHMARKS } from "../data/perfumes";
import {
  analyzeCandidateOverlap,
  fetchScentoContrast,
  fetchScentoPortrait,
  searchScentoPerfumes,
  type CandidateAudit,
  type ScentoContrast,
  type ScentoPortrait,
  type ScentoSearchMatch,
} from "../lib/scentoClient";
import type { Perfume } from "../types";

interface OverlapScannerProps {
  perfumes: Perfume[];
  includePlanned: boolean;
  japanChecklist: Record<string, boolean>;
  onToggleJapanCheck: (id: string) => void;
  onAddToCabinet: (perfume: Perfume) => void;
  onInspectPerfume: (id: string) => void;
}

const QUICK_CANDIDATES = [
  { label: "Diptyque Tam Dao", query: "Tam Dao" },
  { label: "Xerjoff Naxos", query: "Naxos" },
  { label: "Nishane Ani", query: "Ani Nishane" },
  { label: "Initio Musk Therapy", query: "Musk Therapy" },
  { label: "Byredo Super Cedar", query: "Super Cedar" },
  { label: "TF Grey Vetiver", query: "Grey Vetiver" },
  { label: "Le Labo Another 13", query: "Another 13" },
  { label: "Xerjoff Torino 21", query: "Torino 21" },
  { label: "MM Lazy Sunday Morning", query: "Lazy Sunday Morning" },
];

const QUICK_DUELS = [
  { label: "Tam Dao vs Super Cedar（純木對決）", a: "Tam Dao", b: "Super Cedar" },
  { label: "Nishane Ani vs Xerjoff Naxos（秋冬沙龍）", a: "Ani Nishane", b: "Naxos" },
  {
    label: "Musk Therapy vs Another 13（高級潔淨）",
    a: "Musk Therapy",
    b: "Another 13",
  },
];

const JAPAN_LV_ITEMS = [
  {
    id: "jp-lv-buy",
    label: "日本 LV 專門店買 Imagination 100ml + Afternoon Swim 100ml（¥50,600/支，帶護照退稅）",
  },
  {
    id: "jp-lv-samples",
    label: "禮貌向 SA 問免費 2ml 試香（優先搶：Symphony → Ombre Nomade → Pacific Chill → LVers）",
  },
  {
    id: "jp-loft-yamada",
    label: "行 LoFt / HANDS 搵 Yamada Atomizer 隨身細霧瓶（裝 Afternoon Swim 帶出街補噴）",
  },
  {
    id: "jp-luggage",
    label: "原裝連盒寄艙返香港先拆封分裝（避免機艙氣壓滲漏）",
  },
  {
    id: "jp-original-bottle",
    label: "同朋友 50/50 交換後一人留 1 個原裝 LV 瓶（日後專門店 Refill 平約 35–40%）",
  },
  {
    id: "jp-ptfe-tape",
    label: "返港用 20ml 針筒＋喇叭口轉換頭分裝，螺口纏 2–3 圈白色水電生料帶封實防揮發",
  },
];

const BUILTIN_SAMPLE: ScentoPortrait = {
  slug: "tam-dao-diptyque",
  name: "Tam Dao Eau de Parfum",
  house: "Diptyque",
  concentration: "eau de parfum",
  family: "Wood & Root",
  lede: "示範範例（點擊上方或搜尋即向 Scento 實時查詢 1,600+ 支香水）：乾燥寺廟檀木、雪松與柏樹，零甜味純木結構。",
  isLinear: false,
  pyramid: {
    top: ["Italian Cypress", "Myrtle", "Rose"],
    heart: ["Sandalwood", "Cedarwood"],
    base: ["Brazilian Rosewood", "Spices", "Amber", "White Musk"],
  },
  flatNotes: [
    "Italian Cypress",
    "Myrtle",
    "Rose",
    "Sandalwood",
    "Cedarwood",
    "Brazilian Rosewood",
    "Spices",
    "Amber",
    "White Musk",
  ],
  seasons: ["autumn", "winter", "spring"],
  scentoUrl: "https://www.scento.com/perfumes/tam-dao-diptyque",
  cite: "示範資料 · 搜尋後由 Scento Perfume API (scento.com) 實時更新",
};

const FX_DEFAULTS: Record<string, { label: string; rate: number; defaultRefund: number }> = {
  JPY: { label: "JPY 日圓", rate: 0.05, defaultRefund: 8.5 },
  HKD: { label: "HKD 港幣", rate: 1, defaultRefund: 0 },
  EUR: { label: "EUR 歐元", rate: 8.4, defaultRefund: 12 },
  GBP: { label: "GBP 英鎊", rate: 9.9, defaultRefund: 0 },
  USD: { label: "USD 美元", rate: 7.8, defaultRefund: 0 },
};

function NotesBlock({ portrait }: { portrait: ScentoPortrait }) {
  if (portrait.isLinear) {
    return (
      <div className="rounded-lg border border-[var(--edge)] bg-[var(--paper)] p-3 text-xs">
        <div className="text-[11px] text-[var(--ink-soft)] mb-1">
          官方線性香調（未分前中後調）
        </div>
        <div className="text-[var(--ink)] leading-relaxed">
          {portrait.flatNotes.join(" · ")}
        </div>
      </div>
    );
  }
  return (
    <div className="grid grid-cols-3 gap-2 text-xs">
      {(
        [
          ["前調 Top", portrait.pyramid.top],
          ["中調 Heart", portrait.pyramid.heart],
          ["基調 Base", portrait.pyramid.base],
        ] as const
      ).map(([label, arr]) => (
        <div
          key={label}
          className="rounded-lg border border-[var(--edge)] bg-[var(--paper)] p-2.5"
        >
          <div className="text-[11px] text-[var(--ink-soft)] mb-1">{label}</div>
          <div className="text-[var(--ink)] leading-snug">
            {arr.length > 0 ? arr.join(", ") : "—"}
          </div>
        </div>
      ))}
    </div>
  );
}

export function OverlapScanner({
  perfumes,
  includePlanned,
  japanChecklist,
  onToggleJapanCheck,
  onAddToCabinet,
  onInspectPerfume,
}: OverlapScannerProps) {
  const [mode, setMode] = useState<"single" | "duel">("single");

  // Single check state
  const [searchText, setSearchText] = useState("");
  const [searching, setSearching] = useState(false);
  const [loadingPortrait, setLoadingPortrait] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [matches, setMatches] = useState<ScentoSearchMatch[]>([]);
  const [portrait, setPortrait] = useState<ScentoPortrait>(BUILTIN_SAMPLE);
  const [addedNotice, setAddedNotice] = useState<string | null>(null);

  // Contrast Duel state
  const [duelInputA, setDuelInputA] = useState("Tam Dao");
  const [duelInputB, setDuelInputB] = useState("Super Cedar");
  const [duelLoading, setDuelLoading] = useState(false);
  const [duelError, setDuelError] = useState<string | null>(null);
  const [duelResult, setDuelResult] = useState<{
    a: ScentoPortrait;
    b: ScentoPortrait;
    auditA: CandidateAudit;
    auditB: CandidateAudit;
    contrast: ScentoContrast | null;
  } | null>(null);

  // Manual fallback mode
  const [showManual, setShowManual] = useState(false);
  const [manualName, setManualName] = useState("");
  const [manualNotes, setManualNotes] = useState("");
  const [manualFamily, setManualFamily] = useState("Wood & Root");

  // Japan LV Checklist accordion
  const [showJapanChecklist, setShowJapanChecklist] = useState(true);

  // Arbitrage calculator state
  const [currency, setCurrency] = useState<keyof typeof FX_DEFAULTS>("JPY");
  const [fxRate, setFxRate] = useState("0.050");
  const [foreignPrice, setForeignPrice] = useState("50600");
  const [bottleMl, setBottleMl] = useState("100");
  const [taxRefundPct, setTaxRefundPct] = useState("8.5");
  const [cardNetPct, setCardNetPct] = useState("0");
  const [hkBenchmark, setHkBenchmark] = useState("2900");

  const audit = useMemo(() => {
    return analyzeCandidateOverlap(
      {
        name: portrait.name,
        family: portrait.family,
        notes: portrait.flatNotes,
        seasons: portrait.seasons,
      },
      perfumes,
      includePlanned
    );
  }, [portrait, perfumes, includePlanned]);

  const calc = useMemo(() => {
    const price = Math.max(0, Number(foreignPrice) || 0);
    const rate = Math.max(0, Number(fxRate) || 0);
    const ml = Math.max(1, Number(bottleMl) || 100);
    const refund = Math.max(0, Math.min(30, Number(taxRefundPct) || 0));
    const cardAdj = Number(cardNetPct) || 0;
    const bench = Math.max(0, Number(hkBenchmark) || 0);

    const afterTaxForeign = price * (1 - refund / 100);
    const netHkd = Math.round(afterTaxForeign * rate * (1 + cardAdj / 100));
    const perMl = Math.round((netHkd / ml) * 10) / 10;
    const diff = bench > 0 ? bench - netHkd : 0;
    return { netHkd, perMl, diff, bench };
  }, [foreignPrice, fxRate, bottleMl, taxRefundPct, cardNetPct, hkBenchmark]);

  const checkedCount = JAPAN_LV_ITEMS.filter((i) => japanChecklist[i.id]).length;

  async function runSearch(q: string, autoLoadFirst = false) {
    const trimmed = q.trim();
    if (!trimmed) return;
    setSearchText(trimmed);
    setSearching(true);
    setApiError(null);
    setAddedNotice(null);
    try {
      const res = await searchScentoPerfumes(trimmed);
      setMatches(res.matches);
      if (res.matches.length === 0) {
        setApiError(`Scento 暫時未搵到「${trimmed}」，可以改用下方手動輸入香調掃描。`);
      } else if (autoLoadFirst) {
        await loadPortrait(res.matches[0].id);
      }
    } catch (err) {
      setApiError(
        err instanceof Error
          ? `${err.message}（離線或網絡受限時，可用下方手動香調掃描）`
          : "無法連線至 Scento API，請稍後重試或使用手動掃描。"
      );
    } finally {
      setSearching(false);
    }
  }

  async function loadPortrait(slug: string) {
    setLoadingPortrait(true);
    setApiError(null);
    setAddedNotice(null);
    try {
      const p = await fetchScentoPortrait(slug);
      setPortrait(p);
    } catch (err) {
      setApiError(
        err instanceof Error ? err.message : "未能載入該香水詳細三調，請重試。"
      );
    } finally {
      setLoadingPortrait(false);
    }
  }

  async function runDuel(queryA: string, queryB: string) {
    const qa = queryA.trim();
    const qb = queryB.trim();
    if (!qa || !qb) {
      setDuelError("請輸入兩支香水英文名稱再對比。");
      return;
    }
    setDuelInputA(qa);
    setDuelInputB(qb);
    setDuelLoading(true);
    setDuelError(null);
    try {
      const [resA, resB] = await Promise.all([
        searchScentoPerfumes(qa),
        searchScentoPerfumes(qb),
      ]);
      if (resA.matches.length === 0) {
        throw new Error(`Scento 搵唔到第一支「${qa}」，請試用英文品牌加香名。`);
      }
      if (resB.matches.length === 0) {
        throw new Error(`Scento 搵唔到第二支「${qb}」，請試用英文品牌加香名。`);
      }
      const slugA = resA.matches[0].id;
      const slugB = resB.matches[0].id;

      const [portA, portB, contrast] = await Promise.all([
        fetchScentoPortrait(slugA),
        fetchScentoPortrait(slugB),
        fetchScentoContrast(slugA, slugB),
      ]);

      const auditA = analyzeCandidateOverlap(
        {
          name: portA.name,
          family: portA.family,
          notes: portA.flatNotes,
          seasons: portA.seasons,
        },
        perfumes,
        includePlanned
      );
      const auditB = analyzeCandidateOverlap(
        {
          name: portB.name,
          family: portB.family,
          notes: portB.flatNotes,
          seasons: portB.seasons,
        },
        perfumes,
        includePlanned
      );

      setDuelResult({ a: portA, b: portB, auditA, auditB, contrast });
    } catch (err) {
      setDuelError(
        err instanceof Error ? err.message : "並排對比查詢失敗，請檢查網絡或重試。"
      );
    } finally {
      setDuelLoading(false);
    }
  }

  function handleManualAnalyze(e: React.FormEvent) {
    e.preventDefault();
    const notes = manualNotes
      .split(/[,，、]/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (!manualName.trim() || notes.length === 0) return;
    setPortrait({
      slug: "manual-check",
      name: manualName.trim(),
      house: "手動輸入",
      family: manualFamily,
      lede: "按你手動輸入嘅香材即時對比香櫃重疊度。",
      isLinear: true,
      pyramid: { top: [], heart: notes, base: [] },
      flatNotes: notes,
      cite: "手動輸入對比（非 Scento 數據庫條目）",
    });
    setAddedNotice(null);
  }

  function handleQuickAddToCabinet(target: ScentoPortrait, targetAudit: CandidateAudit) {
    const newItem: Perfume = {
      id: `${target.slug}-${Date.now().toString(36)}`,
      brand: target.house || "Niche",
      name: target.name,
      concentration: target.concentration?.toLowerCase().includes("extrait")
        ? "Extrait"
        : target.concentration?.toLowerCase().includes("toilette")
        ? "EDT"
        : "EDP",
      category: "planned",
      bottleMl: 50,
      remainingMl: 50,
      scentoFamily: target.family,
      scentoSubfamily: target.subfamily,
      scentoSlug: target.slug,
      scentoUrl: target.scentoUrl,
      scentoVerified:
        target.slug !== "manual-check" && target.slug !== "tam-dao-diptyque",
      pyramid: target.pyramid,
      longevity: "6–8 小時",
      longevityHours: [6, 8],
      imagery: target.character || target.lede,
      remindsOf: targetAudit.topMatches[0]
        ? `最接近現有 ${targetAudit.topMatches[0].perfume.brand} ${targetAudit.topMatches[0].perfume.name}（約 ${targetAudit.topMatches[0].similarityPct}%）`
        : "待實測",
      seasons: ["autumn", "spring"],
      tempRangeC: [14, 26],
      occasions: ["campus", "cafe_date"],
      palettes: ["ivy_knit", "athletic_clean"],
      outfitFormula: "待實測配襯",
      sprayGuide: "2–3 噴",
      maxSprays: 3,
      gymPolicy: "avoid",
      wardPolicy: "avoid",
      plannedMeta: "由買前掃描加入預定試香清單",
    };
    onAddToCabinet(newItem);
    setAddedNotice(`已加入香櫃「預定入手」：${newItem.brand} – ${newItem.name}`);
  }

  const duelRecommendation = useMemo(() => {
    if (!duelResult) return null;
    const scoreOf = (a: CandidateAudit) =>
      (a.fillsGaps.length > 0 ? 40 : 0) - a.maxSimilarityPct;
    const sA = scoreOf(duelResult.auditA);
    const sB = scoreOf(duelResult.auditB);
    if (Math.abs(sA - sB) <= 5) {
      return `兩支對你現有香櫃嘅補位度接近（重疊度 ${duelResult.auditA.maxSimilarityPct}% vs ${duelResult.auditB.maxSimilarityPct}%），可直接按試香上手留香同價錢揀。`;
    }
    const winner = sA > sB ? duelResult.a : duelResult.b;
    const winnerAudit = sA > sB ? duelResult.auditA : duelResult.auditB;
    return `對你現有 24 支櫃而言，「${winner.house} – ${winner.name}」更值得優先試（重疊度 ${winnerAudit.maxSimilarityPct}%${
      winnerAudit.fillsGaps[0] ? `，命中空缺「${winnerAudit.fillsGaps[0].title}」` : ""
    }）。`;
  }, [duelResult]);

  return (
    <section className="flex flex-col gap-6" aria-label="買前查重疊與格價">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="ts-title m-0 text-[clamp(1.3rem,1.05rem+0.7vw,1.7rem)] text-[var(--ink)]">
            買前查重疊 & 格價防雷
          </h1>
          <p className="mt-1 mb-0 text-sm text-[var(--ink-muted)]">
            直連 Scento 免費官方香水庫（1,600+ 支），掃描重疊度、兩支並排對決，並計日本／海外退稅價對比香港水貨。
          </p>
        </div>

        {/* Mode switch: Single Check vs 2-Perfume Contrast Duel */}
        <div
          className="inline-flex rounded-xl border border-[var(--edge-strong)] bg-[var(--surface)] p-1"
          role="group"
          aria-label="掃描模式"
        >
          <button
            type="button"
            onClick={() => setMode("single")}
            aria-pressed={mode === "single"}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
              mode === "single"
                ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            單支查重疊
          </button>
          <button
            type="button"
            onClick={() => setMode("duel")}
            aria-pressed={mode === "duel"}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
              mode === "duel"
                ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            <Scale className="h-3.5 w-3.5" aria-hidden="true" />
            兩支並排對決
          </button>
        </div>
      </div>

      {/* MODE A: Single Candidate Overlap Check */}
      {mode === "single" && (
        <div className="rounded-2xl border border-[var(--edge-strong)] bg-[var(--surface)] p-5 flex flex-col gap-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runSearch(searchText, false);
            }}
            className="flex flex-wrap gap-2"
          >
            <div className="relative flex-1 min-w-[15rem]">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-soft)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="輸入心水香水（英文名最準，例如 Xerjoff Naxos、Initio Musk Therapy、Nishane Ani）"
                aria-label="搜尋 Scento 香水資料庫"
                className="w-full rounded-lg border border-[var(--edge-strong)] bg-[var(--paper)] py-2.5 pl-9 pr-3 text-sm text-[var(--ink)]"
              />
            </div>
            <button type="submit" disabled={searching} className="ts-button">
              {searching ? "搜尋中…" : "查詢 Scento 三調"}
            </button>
          </form>

          {/* Verified 1-tap candidate chips */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-[var(--ink-soft)] mr-1">已驗證候選一鍵查：</span>
            {QUICK_CANDIDATES.map((c) => (
              <button
                key={c.label}
                type="button"
                onClick={() => runSearch(c.query, true)}
                className="rounded-md border border-[var(--edge)] bg-[var(--surface-subtle)] px-2.5 py-1 text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--ink)] cursor-pointer"
              >
                {c.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setShowManual((v) => !v)}
              className="ml-auto text-[var(--accent)] underline cursor-pointer"
            >
              {showManual ? "收起手動輸入" : "搵唔到？手動輸香調"}
            </button>
          </div>

          {apiError && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs"
              style={{
                backgroundColor: "var(--warn-bg)",
                borderColor: "var(--warn-edge)",
                color: "var(--warn-ink)",
              }}
            >
              <span>{apiError}</span>
              {searchText.trim() && (
                <button
                  type="button"
                  onClick={() => runSearch(searchText, false)}
                  className="font-semibold underline cursor-pointer"
                >
                  重試「{searchText}」
                </button>
              )}
            </div>
          )}

          {matches.length > 0 && (
            <div className="flex flex-wrap gap-2 border-t border-[var(--edge)] pt-3">
              {matches.slice(0, 8).map((m) => (
                <button
                  key={`${m.id}-${m.name}`}
                  type="button"
                  onClick={() => loadPortrait(m.id)}
                  className={`rounded-lg border px-3 py-1.5 text-left text-xs cursor-pointer transition-colors ${
                    portrait.slug === m.id
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--ink)] font-semibold"
                      : "border-[var(--edge)] bg-[var(--paper)] text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
                  }`}
                >
                  <div className="font-medium text-[var(--ink)]">{m.name}</div>
                  <div className="text-[11px] text-[var(--ink-soft)]">
                    {m.house ?? m.family ?? ""}
                  </div>
                </button>
              ))}
            </div>
          )}

          {showManual && (
            <form
              onSubmit={handleManualAnalyze}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 border-t border-[var(--edge)] pt-3 text-sm"
            >
              <input
                type="text"
                value={manualName}
                onChange={(e) => setManualName(e.target.value)}
                placeholder="香水名（如 BDK Gris Charnel / LV Pacific Chill）"
                className="sm:col-span-3 rounded-lg border border-[var(--edge-strong)] bg-[var(--paper)] px-3 py-2 text-[var(--ink)]"
              />
              <input
                type="text"
                value={manualNotes}
                onChange={(e) => setManualNotes(e.target.value)}
                placeholder="英文香調（逗號隔開：Fig, Black Tea, Cardamom, Sandalwood, Tonka）"
                className="sm:col-span-5 rounded-lg border border-[var(--edge-strong)] bg-[var(--paper)] px-3 py-2 text-[var(--ink)]"
              />
              <select
                value={manualFamily}
                onChange={(e) => setManualFamily(e.target.value)}
                className="sm:col-span-2 rounded-lg border border-[var(--edge-strong)] bg-[var(--paper)] px-2.5 py-2 text-[var(--ink)]"
              >
                <option value="Wood & Root">Wood & Root</option>
                <option value="Amber & Resin">Amber & Resin</option>
                <option value="Sunlit Citrus">Sunlit Citrus</option>
                <option value="Green Leaf">Green Leaf</option>
                <option value="Velvet Sweet">Velvet Sweet</option>
                <option value="Skin Musk">Skin Musk</option>
                <option value="Oud Court">Oud Court</option>
              </select>
              <button type="submit" className="sm:col-span-2 ts-button !min-h-10 !text-xs">
                即掃重疊
              </button>
            </form>
          )}

          {/* Answer directly under its source */}
          <div
            className={`border-t border-[var(--edge)] pt-4 transition-opacity ${
              loadingPortrait ? "opacity-60" : "opacity-100"
            }`}
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-6 flex flex-col gap-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="text-xs text-[var(--ink-soft)]">
                      {portrait.house}
                      {portrait.year ? ` · ${portrait.year}` : ""}
                      {portrait.concentration ? ` · ${portrait.concentration}` : ""}
                    </div>
                    <h2 className="ts-title m-0 mt-0.5 text-xl text-[var(--ink)]">
                      {portrait.name}
                    </h2>
                    <div className="text-xs text-[var(--accent)] mt-0.5">
                      Scento 家族：{portrait.family}
                      {portrait.subfamily ? ` / ${portrait.subfamily}` : ""}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleQuickAddToCabinet(portrait, audit)}
                    className="ts-button-secondary !min-h-8 !px-2.5 !text-xs shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    加入預定清單
                  </button>
                </div>

                {addedNotice && (
                  <p className="m-0 text-xs font-medium text-[var(--ok-ink)]">
                    {addedNotice}
                  </p>
                )}

                <p className="m-0 text-xs text-[var(--ink-muted)] leading-relaxed">
                  {portrait.lede}
                </p>

                <NotesBlock portrait={portrait} />

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--ink-soft)]">
                  <span>{portrait.cite}</span>
                  {portrait.scentoUrl && (
                    <a
                      href={portrait.scentoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[var(--accent)] hover:underline"
                    >
                      打開 scento.com 原頁
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>

              <div className="lg:col-span-6 flex flex-col gap-3">
                <div
                  className="rounded-xl border p-4"
                  style={{
                    backgroundColor:
                      audit.verdict === "gap_filler"
                        ? "var(--ok-bg)"
                        : audit.verdict === "high_overlap"
                        ? "var(--danger-bg)"
                        : "var(--warn-bg)",
                    borderColor: "var(--edge)",
                    color:
                      audit.verdict === "gap_filler"
                        ? "var(--ok-ink)"
                        : audit.verdict === "high_overlap"
                        ? "var(--danger-ink)"
                        : "var(--warn-ink)",
                  }}
                >
                  <div className="flex items-center gap-2 font-semibold text-sm">
                    {audit.verdict === "gap_filler" ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    ) : audit.verdict === "high_overlap" ? (
                      <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    )}
                    <span>{audit.verdictLabel}</span>
                  </div>
                  <p className="mt-1.5 mb-0 text-xs leading-relaxed opacity-95">
                    {audit.verdictSummary}
                  </p>
                </div>

                {audit.fillsGaps.length > 0 && (
                  <div className="rounded-xl border border-[var(--edge)] bg-[var(--paper)] p-3 text-xs">
                    <div className="font-semibold text-[var(--ink)]">
                      命中香櫃空缺：{audit.fillsGaps.map((g) => g.title).join("、")}
                    </div>
                    <p className="m-0 mt-1 text-[var(--ink-muted)]">
                      {audit.fillsGaps[0].reason}
                    </p>
                  </div>
                )}

                <div>
                  <div className="text-xs font-semibold text-[var(--ink)] mb-2">
                    同你現有香櫃最接近嘅 3 支
                  </div>
                  <div className="flex flex-col gap-2">
                    {audit.topMatches.map((m) => (
                      <div
                        key={m.perfume.id}
                        className="flex items-center justify-between gap-3 rounded-lg border border-[var(--edge)] bg-[var(--paper)] px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => onInspectPerfume(m.perfume.id)}
                            className="font-semibold text-[var(--ink)] hover:text-[var(--accent)] cursor-pointer text-left"
                          >
                            {m.perfume.brand} – {m.perfume.name}
                          </button>
                          <div className="text-[11px] text-[var(--ink-soft)] truncate">
                            {m.sharedNotes.length > 0
                              ? `共通香材：${m.sharedNotes.join(", ")}`
                              : "無直接重疊主材"}
                            {m.sameFamily ? " · 同家族" : ""}
                          </div>
                        </div>
                        <span className="shrink-0 font-semibold tabular-nums text-[var(--ink)]">
                          {m.similarityPct}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODE B: Live 2-Perfume Scento Contrast Duel */}
      {mode === "duel" && (
        <div className="rounded-2xl border border-[var(--edge-strong)] bg-[var(--surface)] p-5 flex flex-col gap-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runDuel(duelInputA, duelInputB);
            }}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end text-sm"
          >
            <label className="sm:col-span-5 flex flex-col gap-1">
              <span className="text-xs text-[var(--ink-muted)]">選手 A（英文香名）</span>
              <input
                type="text"
                value={duelInputA}
                onChange={(e) => setDuelInputA(e.target.value)}
                placeholder="例如 Tam Dao"
                className="rounded-lg border border-[var(--edge-strong)] bg-[var(--paper)] px-3 py-2 text-[var(--ink)]"
              />
            </label>
            <label className="sm:col-span-5 flex flex-col gap-1">
              <span className="text-xs text-[var(--ink-muted)]">選手 B（英文香名）</span>
              <input
                type="text"
                value={duelInputB}
                onChange={(e) => setDuelInputB(e.target.value)}
                placeholder="例如 Super Cedar"
                className="rounded-lg border border-[var(--edge-strong)] bg-[var(--paper)] px-3 py-2 text-[var(--ink)]"
              />
            </label>
            <button
              type="submit"
              disabled={duelLoading}
              className="sm:col-span-2 ts-button"
            >
              {duelLoading ? "比對中…" : "並排對決"}
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-[var(--ink-soft)] mr-1">熱門空缺組合一鍵對決：</span>
            {QUICK_DUELS.map((d) => (
              <button
                key={d.label}
                type="button"
                onClick={() => runDuel(d.a, d.b)}
                className="rounded-md border border-[var(--edge)] bg-[var(--surface-subtle)] px-2.5 py-1 text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--ink)] cursor-pointer"
              >
                {d.label}
              </button>
            ))}
          </div>

          {duelError && (
            <div
              role="alert"
              className="rounded-lg border px-3 py-2 text-xs"
              style={{
                backgroundColor: "var(--warn-bg)",
                borderColor: "var(--warn-edge)",
                color: "var(--warn-ink)",
              }}
            >
              {duelError}
            </div>
          )}

          {duelResult ? (
            <div className="border-t border-[var(--edge)] pt-4 flex flex-col gap-4">
              {duelRecommendation && (
                <div
                  className="rounded-xl border px-4 py-3 text-xs leading-relaxed"
                  style={{
                    backgroundColor: "var(--accent-soft)",
                    borderColor: "var(--edge)",
                    color: "var(--ink)",
                  }}
                >
                  <div className="font-semibold text-[var(--accent)] mb-0.5">
                    對比你現有 24 支香櫃結論
                  </div>
                  <div>{duelRecommendation}</div>
                  {duelResult.contrast?.lede && (
                    <div className="mt-1.5 text-[var(--ink-muted)]">
                      Scento 官方摘要：{duelResult.contrast.lede}
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { p: duelResult.a, a: duelResult.auditA, tag: "選手 A" },
                  { p: duelResult.b, a: duelResult.auditB, tag: "選手 B" },
                ].map(({ p, a, tag }) => (
                  <div
                    key={tag}
                    className="rounded-xl border border-[var(--edge)] bg-[var(--paper)] p-4 flex flex-col gap-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs text-[var(--ink-soft)]">
                          {tag} · {p.house} · {p.family}
                        </div>
                        <h3 className="ts-title m-0 mt-0.5 text-lg text-[var(--ink)]">
                          {p.name}
                        </h3>
                      </div>
                      <span
                        className="rounded-md px-2 py-0.5 text-xs font-semibold tabular-nums"
                        style={{
                          backgroundColor:
                            a.verdict === "gap_filler"
                              ? "var(--ok-bg)"
                              : a.verdict === "high_overlap"
                              ? "var(--danger-bg)"
                              : "var(--warn-bg)",
                          color:
                            a.verdict === "gap_filler"
                              ? "var(--ok-ink)"
                              : a.verdict === "high_overlap"
                              ? "var(--danger-ink)"
                              : "var(--warn-ink)",
                        }}
                      >
                        重疊 {a.maxSimilarityPct}%
                      </span>
                    </div>

                    <div className="text-xs font-medium text-[var(--ink)]">
                      {a.verdictLabel}
                    </div>

                    <NotesBlock portrait={p} />

                    <div className="text-xs text-[var(--ink-muted)]">
                      最似你現有：
                      {a.topMatches[0]
                        ? `${a.topMatches[0].perfume.brand} ${a.topMatches[0].perfume.name}（${a.topMatches[0].similarityPct}%）`
                        : "—"}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                      <button
                        type="button"
                        onClick={() => handleQuickAddToCabinet(p, a)}
                        className="ts-button-secondary !min-h-8 !px-2.5 !text-xs"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        加入預定
                      </button>
                      {p.scentoUrl && (
                        <a
                          href={p.scentoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[var(--accent)] hover:underline"
                        >
                          scento.com
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <div className="text-[11px] text-[var(--ink-soft)]">
                Source: Scento Perfume API, scento.com
              </div>
            </div>
          ) : (
            <p className="m-0 text-xs text-[var(--ink-muted)]">
              揀上方其中一組熱門對決，或者輸入任何兩支心水香水英文名，即可一次過比對官方三調同你現有香櫃重疊度。
            </p>
          )}
        </div>
      )}

      {/* Japan LV Purchase & Decanting Practical Checklist */}
      <div className="rounded-2xl border border-[var(--edge)] bg-[var(--surface)] p-5">
        <button
          type="button"
          onClick={() => setShowJapanChecklist((v) => !v)}
          className="flex w-full items-center justify-between gap-3 text-left cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <Plane className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <h2 className="m-0 text-base font-semibold text-[var(--ink)]">
              日本買香 & LV 50/50 分裝實戰清單
            </h2>
            <span className="text-xs text-[var(--ink-soft)] tabular-nums">
              （已完成 {checkedCount} / {JAPAN_LV_ITEMS.length}）
            </span>
          </div>
          {showJapanChecklist ? (
            <ChevronUp className="h-4 w-4 text-[var(--ink-muted)]" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[var(--ink-muted)]" aria-hidden="true" />
          )}
        </button>

        {showJapanChecklist && (
          <div className="mt-3.5 grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {JAPAN_LV_ITEMS.map((item) => {
              const checked = !!japanChecklist[item.id];
              return (
                <label
                  key={item.id}
                  className={`flex items-start gap-2.5 rounded-xl border p-3 text-xs leading-relaxed cursor-pointer transition-colors ${
                    checked
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--ink-muted)] line-through"
                      : "border-[var(--edge)] bg-[var(--paper)] text-[var(--ink)] hover:border-[var(--edge-strong)]"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleJapanCheck(item.id)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent)]"
                  />
                  <span>{item.label}</span>
                </label>
              );
            })}
          </div>
        )}
      </div>

      {/* HK / Japan Price Arbitrage Calculator + Trusted HK Shops */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 rounded-2xl border border-[var(--edge)] bg-[var(--surface)] p-5 flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <Calculator className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <h2 className="m-0 text-base font-semibold text-[var(--ink)]">
              海外退稅價 vs 香港水貨格價計數機
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
            <label className="flex flex-col gap-1">
              <span className="text-xs text-[var(--ink-muted)]">貨幣</span>
              <select
                value={currency}
                onChange={(e) => {
                  const key = e.target.value as keyof typeof FX_DEFAULTS;
                  setCurrency(key);
                  setFxRate(String(FX_DEFAULTS[key].rate));
                  setTaxRefundPct(String(FX_DEFAULTS[key].defaultRefund));
                }}
                className="rounded-lg border border-[var(--edge-strong)] bg-[var(--paper)] px-2.5 py-2 text-[var(--ink)]"
              >
                {Object.entries(FX_DEFAULTS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs text-[var(--ink-muted)]">標價（外幣/港幣）</span>
              <input
                type="number"
                value={foreignPrice}
                onChange={(e) => setForeignPrice(e.target.value)}
                className="rounded-lg border border-[var(--edge-strong)] bg-[var(--paper)] px-2.5 py-2 tabular-nums text-[var(--ink)]"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs text-[var(--ink-muted)]">匯率（1 外幣 → HKD）</span>
              <input
                type="number"
                step="0.001"
                value={fxRate}
                onChange={(e) => setFxRate(e.target.value)}
                className="rounded-lg border border-[var(--edge-strong)] bg-[var(--paper)] px-2.5 py-2 tabular-nums text-[var(--ink)]"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs text-[var(--ink-muted)]">退稅實收（%）</span>
              <input
                type="number"
                step="0.5"
                value={taxRefundPct}
                onChange={(e) => setTaxRefundPct(e.target.value)}
                className="rounded-lg border border-[var(--edge-strong)] bg-[var(--paper)] px-2.5 py-2 tabular-nums text-[var(--ink)]"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs text-[var(--ink-muted)]">容量（ml）</span>
              <input
                type="number"
                value={bottleMl}
                onChange={(e) => setBottleMl(e.target.value)}
                className="rounded-lg border border-[var(--edge-strong)] bg-[var(--paper)] px-2.5 py-2 tabular-nums text-[var(--ink)]"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs text-[var(--ink-muted)]">香港參考價（HKD）</span>
              <input
                type="number"
                value={hkBenchmark}
                onChange={(e) => setHkBenchmark(e.target.value)}
                className="rounded-lg border border-[var(--edge-strong)] bg-[var(--paper)] px-2.5 py-2 tabular-nums text-[var(--ink)]"
              />
            </label>
          </div>

          <label className="flex items-center justify-between gap-3 text-xs text-[var(--ink-muted)]">
            <span>信用卡淨手續費 / 回贈（例：Mox 0% 填 0；有 2% 淨回贈填 -2；外幣手續費 1.95% 填 1.95）</span>
            <input
              type="number"
              step="0.1"
              value={cardNetPct}
              onChange={(e) => setCardNetPct(e.target.value)}
              className="w-20 rounded-md border border-[var(--edge-strong)] bg-[var(--paper)] px-2 py-1 text-right tabular-nums text-[var(--ink)]"
            />
          </label>

          <div className="grid grid-cols-3 gap-3 rounded-xl bg-[var(--surface-subtle)] p-3.5 tabular-nums">
            <div>
              <div className="text-xs text-[var(--ink-soft)]">淨入手價</div>
              <div className="mt-0.5 text-lg font-semibold text-[var(--ink)]">
                HK${calc.netHkd.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-xs text-[var(--ink-soft)]">每 ml 成本</div>
              <div className="mt-0.5 text-lg font-semibold text-[var(--ink)]">
                HK${calc.perMl}
              </div>
            </div>
            <div>
              <div className="text-xs text-[var(--ink-soft)]">對比香港參考價</div>
              <div
                className="mt-0.5 text-lg font-semibold"
                style={{
                  color:
                    calc.diff > 0
                      ? "var(--ok-ink)"
                      : calc.diff < 0
                      ? "var(--danger-ink)"
                      : "var(--ink)",
                }}
              >
                {calc.bench > 0
                  ? calc.diff >= 0
                    ? `慳 HK$${calc.diff.toLocaleString()}`
                    : `貴 HK$${Math.abs(calc.diff).toLocaleString()}`
                  : "—"}
              </div>
            </div>
          </div>
        </div>

        {/* HK Shop Benchmarks */}
        <div className="lg:col-span-5 rounded-2xl border border-[var(--edge)] bg-[var(--surface)] p-5 flex flex-col gap-3">
          <h2 className="m-0 text-base font-semibold text-[var(--ink)]">
            香港及日本格價參考店
          </h2>
          <div className="flex flex-col gap-3">
            {HK_SHOP_BENCHMARKS.map((shop) => (
              <div
                key={shop.name}
                className="border-b border-[var(--edge)] pb-3 last:border-b-0 last:pb-0 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <a
                    href={shop.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[var(--ink)] hover:text-[var(--accent)]"
                  >
                    {shop.name}
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                  <span className="text-[var(--ink-soft)]">{shop.shipping}</span>
                </div>
                <p className="m-0 mt-1 text-[var(--ink-muted)] leading-relaxed">
                  {shop.note}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
