import { useEffect, useState } from "react";
import { Plus, Search, Sparkles } from "lucide-react";
import {
  catalogEntryToCabinetPerfume,
  inferFamilyFromAccords,
  loadFragranticaCatalog,
  PUBLIC_STARTER_PERFUMES,
  searchFragranticaCatalog,
  type CatalogEntry,
} from "../lib/fragranticaCatalog";
import type { BottleCategory, Perfume } from "../types";
import { PerfumeFlacon } from "./PerfumeFlacon";

interface PublicQuickAddCardProps {
  onAddPerfume: (perfume: Perfume) => void;
  onLoadStarters: (starters: Perfume[]) => void;
  onJumpToScanner?: () => void;
  compact?: boolean;
}

const POPULAR_PICKS = [
  "Chanel Bleu de Chanel Eau de Parfum",
  "Diptyque Philosykos",
  "Le Labo Another 13",
  "Byredo Blanche",
  "Louis Vuitton Imagination",
  "Jo Malone Wood Sage Sea Salt",
  "Maison Francis Kurkdjian Baccarat Rouge 540",
  "Creed Aventus",
];

export function PublicQuickAddCard({
  onAddPerfume,
  onLoadStarters,
  onJumpToScanner,
  compact = false,
}: PublicQuickAddCardProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<CatalogEntry[]>([]);
  const [catalogReady, setCatalogReady] = useState(false);
  const [category, setCategory] = useState<BottleCategory>("full");
  const [bottleMl, setBottleMl] = useState(50);
  const [addedFeedback, setAddedFeedback] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    loadFragranticaCatalog()
      .then(() => {
        if (active) setCatalogReady(true);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      searchFragranticaCatalog(q, 6)
        .then((items) => {
          if (!cancelled) setResults(items);
        })
        .catch(() => {
          if (!cancelled) setResults([]);
        });
    }, 90);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  function handleQuickAddEntry(entry: CatalogEntry) {
    const created = catalogEntryToCabinetPerfume(entry, {
      category,
      bottleMl,
    });
    onAddPerfume(created);
    setAddedFeedback(`已加入：${created.brand} – ${created.name}（${bottleMl} ml）`);
    setQuery("");
    setResults([]);
  }

  async function handleQuickChip(chipQuery: string) {
    const hits = await searchFragranticaCatalog(chipQuery, 1).catch(() => []);
    if (hits[0]) {
      handleQuickAddEntry(hits[0]);
    } else {
      setQuery(chipQuery);
    }
  }

  return (
    <div className="atelier-card-elevated atelier-enter relative overflow-hidden rounded-[1.5rem] p-5 sm:p-6 flex flex-col gap-4">
      {/* Subtle sunlit/warm top accent aura */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-32"
        style={{
          background:
            "radial-gradient(ellipse at 22% 0%, var(--brass-soft) 0%, transparent 72%)",
        }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
        style={{
          background:
            "linear-gradient(90deg, transparent 0%, var(--brass) 35%, var(--accent) 65%, transparent 100%)",
          opacity: 0.45,
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 flex flex-col gap-4">
        <div>
          <div className="atelier-kicker">
            香櫃 · 朋友通用版
            {catalogReady ? "（24,256 支 Fragrantica 香水庫就緒）" : ""}
          </div>
          <h2 className="atelier-display m-0 mt-1 text-[clamp(1.35rem,1.1rem+0.6vw,1.75rem)] leading-[1.15] text-[var(--ink)]">
            {compact ? "搜一搜加入你第一支香水" : "10 秒建立你的個人香櫃"}
          </h2>
          <p className="m-0 mt-1.5 text-xs text-[var(--ink-muted)] leading-relaxed max-w-2xl">
            所有紀錄只會獨立存喺你自己部手機瀏覽器，唔會同其他人共用。輸入英文品牌或香名（支援縮寫如 LV、MFK、BR540、BDK），會自動填入三調、適合季節同氣溫。
          </p>
        </div>

        {/* Capacity & type selector */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-[var(--ink-soft)] mr-1">加入規格：</span>
          {(
            [
              ["full", 100, "100ml 正裝"],
              ["full", 50, "50ml 正裝"],
              ["full", 30, "30ml 正裝"],
              ["decant", 10, "10ml 分裝"],
              ["planned", 50, "預定願望清單"],
            ] as const
          ).map(([cat, ml, label]) => {
            const active = category === cat && bottleMl === ml;
            return (
              <button
                key={label}
                type="button"
                onClick={() => {
                  setCategory(cat);
                  setBottleMl(ml);
                }}
                aria-pressed={active}
                className={`rounded-full border px-3 py-1 cursor-pointer transition-all ${
                  active
                    ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] font-semibold shadow-xs"
                    : "border-[var(--edge)] bg-[var(--paper)] text-[var(--ink-muted)] hover:border-[var(--edge-strong)] hover:text-[var(--ink)]"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Instant 24,256 Search-to-Add input */}
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-soft)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜尋任何香水一鍵加入（例：Bleu de Chanel、Philosykos、Another 13、LV Imagination）"
            aria-label="搜尋香水加入你的香櫃"
            className="w-full rounded-full border border-[var(--edge-strong)] bg-[var(--paper)] py-2.5 pl-10 pr-4 text-sm text-[var(--ink)] placeholder:text-[var(--ink-soft)] focus:border-[var(--accent)]"
          />
        </div>

        {results.length > 0 && (
          <div
            className="flex flex-col divide-y divide-[var(--edge)] rounded-2xl border border-[var(--edge-strong)] bg-[var(--paper)] overflow-hidden"
            style={{ boxShadow: "var(--card-shadow)" }}
          >
            {results.map((item) => {
              const flatNotes = [...item.top, ...item.middle, ...item.base];
              const inferredFamily = inferFamilyFromAccords(
                item.accords,
                flatNotes
              );
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs hover:bg-[var(--surface-subtle)] transition-colors"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="shrink-0 flex items-center justify-center rounded-xl border border-[var(--edge)] bg-[var(--surface)] p-1">
                      <PerfumeFlacon
                        brand={item.brand}
                        name={item.name}
                        family={inferredFamily}
                        notes={flatNotes}
                        category={category}
                        bottleMl={bottleMl}
                        remainingMl={bottleMl}
                        imageUrl={item.imageUrl}
                        fragranticaId={item.fragranticaId}
                        size="xs"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 font-semibold text-[var(--ink)]">
                        <span className="truncate">
                          {item.brand} – {item.name}
                        </span>
                        {item.rating > 0 ? (
                          <span
                            className="shrink-0 tabular-nums"
                            style={{ color: "color-mix(in srgb, var(--brass) 82%, var(--ink))" }}
                          >
                            {item.rating.toFixed(2)}★
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[var(--ink-soft)] truncate">
                        {item.accords.slice(0, 4).join(" · ") ||
                          item.top.slice(0, 3).join(", ")}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleQuickAddEntry(item)}
                    className="ts-button !min-h-8 !rounded-full !px-3.5 !text-xs shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    加入
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {addedFeedback && (
          <p className="m-0 text-xs font-medium text-[var(--ok-ink)]">
            {addedFeedback}
          </p>
        )}

        {/* Popular quick-add chips */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-[var(--ink-soft)] mr-1">熱門一撳加入：</span>
          {POPULAR_PICKS.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => handleQuickChip(name)}
              className="rounded-full border border-[var(--edge)] bg-[var(--surface-subtle)] px-3 py-1 text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--ink)] cursor-pointer transition-colors"
            >
              +{" "}
              {name
                .replace("Maison Francis Kurkdjian ", "MFK ")
                .replace("Louis Vuitton ", "LV ")
                .replace(" Eau de Parfum", " EDP")}
            </button>
          ))}
        </div>

        {/* Starter try-out or jump to scanner */}
        <div className="flex flex-wrap items-center gap-2 border-t border-[var(--edge)] pt-3.5">
          <button
            type="button"
            onClick={() => onLoadStarters(PUBLIC_STARTER_PERFUMES)}
            className="ts-button-secondary !min-h-9 !rounded-full !px-3.5 !text-xs"
          >
            <Sparkles
              className="h-3.5 w-3.5"
              style={{ color: "var(--brass)" }}
              aria-hidden="true"
            />
            先載入 3 支示範香試玩（可隨時刪除）
          </button>
          {onJumpToScanner && (
            <button
              type="button"
              onClick={onJumpToScanner}
              className="ts-button-secondary !min-h-9 !rounded-full !px-3.5 !text-xs"
            >
              直接去搜 24,256 支 Fragrantica 香水
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
