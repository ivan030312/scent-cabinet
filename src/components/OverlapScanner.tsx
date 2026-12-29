import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  ExternalLink,
  Plus,
  Search,
  ShieldAlert,
} from "lucide-react";
import { HK_SHOP_BENCHMARKS } from "../data/perfumes";
import {
  analyzeCandidateOverlap,
  fetchScentoPortrait,
  searchScentoPerfumes,
  type ScentoPortrait,
  type ScentoSearchMatch,
} from "../lib/scentoClient";
import type { Perfume } from "../types";

interface OverlapScannerProps {
  perfumes: Perfume[];
  includePlanned: boolean;
  onAddToCabinet: (perfume: Perfume) => void;
  onInspectPerfume: (id: string) => void;
}

const QUICK_CANDIDATES = [
  { label: "Diptyque Tam Dao", query: "Tam Dao" },
  { label: "BDK Gris Charnel", query: "Gris Charnel" },
  { label: "Nishane Ani", query: "Ani Nishane" },
  { label: "Initio Musk Therapy", query: "Musk Therapy" },
  { label: "TF Grey Vetiver", query: "Grey Vetiver" },
  { label: "Xerjoff Torino 21", query: "Torino 21" },
  { label: "MM Lazy Sunday Morning", query: "Lazy Sunday Morning" },
];

const BUILTIN_SAMPLE: ScentoPortrait = {
  slug: "tam-dao-diptyque",
  name: "Tam Dao Eau de Parfum",
  house: "Diptyque",
  concentration: "eau de parfum",
  family: "Wood & Root",
  lede: "示範範例（點擊上方或搜尋即向 Scento 實時查詢 1,600+ 支香水）：乾燥寺廟檀木、雪松與柏樹，零甜味純木結構。",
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
  scentoUrl: "https://www.scento.com/brand/diptyque",
  cite: "示範資料 · 搜尋後由 Scento Perfume API (scento.com) 實時更新",
};

const FX_DEFAULTS: Record<string, { label: string; rate: number; defaultRefund: number }> = {
  JPY: { label: "JPY 日圓", rate: 0.05, defaultRefund: 8.5 },
  HKD: { label: "HKD 港幣", rate: 1, defaultRefund: 0 },
  EUR: { label: "EUR 歐元", rate: 8.4, defaultRefund: 12 },
  GBP: { label: "GBP 英鎊", rate: 9.9, defaultRefund: 0 },
  USD: { label: "USD 美元", rate: 7.8, defaultRefund: 0 },
};

export function OverlapScanner({
  perfumes,
  includePlanned,
  onAddToCabinet,
  onInspectPerfume,
}: OverlapScannerProps) {
  const [searchText, setSearchText] = useState("");
  const [searching, setSearching] = useState(false);
  const [loadingPortrait, setLoadingPortrait] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [matches, setMatches] = useState<ScentoSearchMatch[]>([]);
  const [portrait, setPortrait] = useState<ScentoPortrait>(BUILTIN_SAMPLE);
  const [addedNotice, setAddedNotice] = useState<string | null>(null);

  // Manual fallback mode
  const [showManual, setShowManual] = useState(false);
  const [manualName, setManualName] = useState("");
  const [manualNotes, setManualNotes] = useState("");
  const [manualFamily, setManualFamily] = useState("Wood & Root");

  // Arbitrage calculator state (pre-filled with user's actual LV Japan 100ml split example!)
  const [currency, setCurrency] = useState<keyof typeof FX_DEFAULTS>("JPY");
  const [fxRate, setFxRate] = useState("0.050");
  const [foreignPrice, setForeignPrice] = useState("50600");
  const [bottleMl, setBottleMl] = useState("100");
  const [taxRefundPct, setTaxRefundPct] = useState("8.5");
  const [cardNetPct, setCardNetPct] = useState("0"); // negative = rebate, positive = FX fee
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
      pyramid: { top: notes, heart: [], base: [] },
      flatNotes: notes,
      cite: "手動輸入對比（非 Scento 數據庫條目）",
    });
    setAddedNotice(null);
  }

  function handleQuickAddToCabinet() {
    const newItem: Perfume = {
      id: `${portrait.slug}-${Date.now().toString(36)}`,
      brand: portrait.house || "Niche",
      name: portrait.name,
      concentration: portrait.concentration?.toLowerCase().includes("extrait")
        ? "Extrait"
        : portrait.concentration?.toLowerCase().includes("toilette")
        ? "EDT"
        : "EDP",
      category: "planned",
      bottleMl: 50,
      remainingMl: 50,
      scentoFamily: portrait.family,
      scentoSubfamily: portrait.subfamily,
      scentoSlug: portrait.slug,
      scentoUrl: portrait.scentoUrl,
      scentoVerified: portrait.slug !== "manual-check" && portrait.slug !== "tam-dao-diptyque",
      pyramid: portrait.pyramid,
      longevity: "6–8 小時",
      longevityHours: [6, 8],
      imagery: portrait.character || portrait.lede,
      remindsOf: audit.topMatches[0]
        ? `最接近現有 ${audit.topMatches[0].perfume.brand} ${audit.topMatches[0].perfume.name}（約 ${audit.topMatches[0].similarityPct}%）`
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

  return (
    <section className="flex flex-col gap-6" aria-label="買前查重疊與格價">
      <div>
        <h1 className="ts-title m-0 text-[clamp(1.3rem,1.05rem+0.7vw,1.7rem)] text-[var(--ink)]">
          買前查重疊 & 格價防雷
        </h1>
        <p className="mt-1 mb-0 text-sm text-[var(--ink-muted)]">
          直連 Scento 免費官方香水庫（1,600+ 支），買香前即掃有冇同你現有 24 支撞味、補唔補到空缺，順便計埋日本／海外退稅價對比香港水貨。
        </p>
      </div>

      {/* Inline Search + Live Scento Results */}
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
              placeholder="輸入心水香水（英文名最準，例如 BDK Gris Charnel、Initio Musk Therapy、Nishane Ani）"
              aria-label="搜尋 Scento 香水資料庫"
              className="w-full rounded-lg border border-[var(--edge-strong)] bg-[var(--paper)] py-2.5 pl-9 pr-3 text-sm text-[var(--ink)]"
            />
          </div>
          <button type="submit" disabled={searching} className="ts-button">
            {searching ? "搜尋中…" : "查詢 Scento 三調"}
          </button>
        </form>

        {/* Quick 1-tap candidate chips */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-[var(--ink-soft)] mr-1">熱門候選一鍵查：</span>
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

        {/* Search result matches picker */}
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

        {/* Manual note input fallback */}
        {showManual && (
          <form
            onSubmit={handleManualAnalyze}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 border-t border-[var(--edge)] pt-3 text-sm"
          >
            <input
              type="text"
              value={manualName}
              onChange={(e) => setManualName(e.target.value)}
              placeholder="香水名（如 LV Pacific Chill）"
              className="sm:col-span-3 rounded-lg border border-[var(--edge-strong)] bg-[var(--paper)] px-3 py-2 text-[var(--ink)]"
            />
            <input
              type="text"
              value={manualNotes}
              onChange={(e) => setManualNotes(e.target.value)}
              placeholder="英文香調（逗號隔開：Citron, Mint, Blackcurrant, Basil）"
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
            {/* Left: Official Portrait */}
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
                  onClick={handleQuickAddToCabinet}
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

            {/* Right: Overlap Verdict & Closest Owned Bottles */}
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

          {/* Live result beside inputs */}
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
