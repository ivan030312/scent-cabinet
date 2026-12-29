import { useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  CloudSun,
  Droplets,
  ExternalLink,
  Layers,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Thermometer,
} from "lucide-react";
import {
  getOccasions,
  OUTFIT_PALETTES,
  WEATHER_PRESETS,
} from "../data/occasions";
import { recommendScents } from "../lib/recommender";
import { getPerfumeFlatNotes, getScentPalette } from "../lib/scentVisuals";
import type {
  LayeringRecipe,
  OccasionId,
  OutfitPalette,
  Perfume,
  WeatherState,
} from "../types";
import { MainAccords } from "./MainAccords";
import { OlfactoryPyramid } from "./OlfactoryPyramid";
import { PerfumeFlacon } from "./PerfumeFlacon";
import { PublicQuickAddCard } from "./PublicQuickAddCard";

interface TodayPickerProps {
  isPublic?: boolean;
  theme?: "light" | "dark";
  sprayBurstKey?: number;
  perfumes: Perfume[];
  recipes: LayeringRecipe[];
  weather: WeatherState;
  weatherLoading: boolean;
  weatherError: string | null;
  onRefreshWeather: () => void;
  onChangeWeather: (next: WeatherState) => void;
  includePlanned: boolean;
  onTogglePlanned: (next: boolean) => void;
  occasion: OccasionId;
  onChangeOccasion: (next: OccasionId) => void;
  palette: OutfitPalette;
  onChangePalette: (next: OutfitPalette) => void;
  onLogWear: (perfume: Perfume, occasion: OccasionId, sprays?: number) => void;
  lastUndoLabel: string | null;
  onUndoLastLog: () => void;
  onInspectPerfume: (perfumeId: string) => void;
  onOpenRecipe: (recipeId: string) => void;
  onAddPerfume?: (perfume: Perfume) => void;
  onLoadStarters?: (starters: Perfume[]) => void;
  onOpenScanner?: () => void;
}

export function TodayPicker({
  isPublic = false,
  theme = "light",
  sprayBurstKey = 0,
  perfumes,
  recipes,
  weather,
  weatherLoading,
  weatherError,
  onRefreshWeather,
  onChangeWeather,
  includePlanned,
  onTogglePlanned,
  occasion,
  onChangeOccasion,
  palette,
  onChangePalette,
  onLogWear,
  lastUndoLabel,
  onUndoLastLog,
  onInspectPerfume,
  onOpenRecipe,
  onAddPerfume,
  onLoadStarters,
  onOpenScanner,
}: TodayPickerProps) {
  const [showExclusions, setShowExclusions] = useState(false);

  const occasionsList = getOccasions(isPublic);
  const occasionMeta =
    occasionsList.find((o) => o.id === occasion) ?? occasionsList[0];

  const result = recommendScents({
    perfumes,
    recipes,
    occasion,
    palette,
    weather,
    includePlanned,
    isPublic,
  });

  const hasPlanned = perfumes.some((p) => p.category === "planned");
  const activeCount = perfumes.filter(
    (p) => (includePlanned || p.category !== "planned") && p.remainingMl > 0
  ).length;

  const findPerfume = (id: string) => perfumes.find((p) => p.id === id);

  const topPalette = result.topPick
    ? getScentPalette(
        result.topPick.perfume.scentoFamily,
        getPerfumeFlatNotes(result.topPick.perfume),
        result.topPick.perfume.name
      )
    : null;

  const topAura = topPalette
    ? theme === "dark"
      ? topPalette.auraDark
      : topPalette.auraLight
    : "transparent";

  return (
    <section className="ts-spotlight atelier-enter" aria-label="今日揀香工作台">
      {/* Bespoke Editorial Atelier Hero Banner (Daylight Travertine ↔ Obsidian Salon) */}
      <div className="hero relative overflow-hidden rounded-[1.5rem] border border-[var(--edge-strong)] shadow-[var(--card-shadow-lg)]">
        {/* Background studio still-life photos crossfading cleanly by theme */}
        <img
          src="./art/atelier-day.jpg"
          alt=""
          aria-hidden="true"
          className="atelier-banner-day pointer-events-none absolute inset-0 h-full w-full object-cover object-[76%_54%] sm:object-right"
        />
        <img
          src="./art/atelier-night.jpg"
          alt=""
          aria-hidden="true"
          className="atelier-banner-night pointer-events-none absolute inset-0 h-full w-full object-cover object-[76%_54%] sm:object-right"
        />

        {/* Feather-soft horizontal gradient veil preserving crystal-clear WCAG AAA contrast on left */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 sm:hidden"
          style={{
            background:
              theme === "dark"
                ? "linear-gradient(100deg, rgba(14,13,11,0.97) 0%, rgba(14,13,11,0.91) 66%, rgba(14,13,11,0.34) 100%)"
                : "linear-gradient(100deg, rgba(246,242,235,0.98) 0%, rgba(246,242,235,0.92) 66%, rgba(246,242,235,0.32) 100%)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 hidden sm:block"
          style={{
            background:
              theme === "dark"
                ? "linear-gradient(96deg, rgba(14,13,11,0.95) 0%, rgba(14,13,11,0.82) 48%, rgba(14,13,11,0.18) 100%)"
                : "linear-gradient(96deg, rgba(246,242,235,0.96) 0%, rgba(246,242,235,0.86) 50%, rgba(246,242,235,0.15) 100%)",
          }}
        />

        <div className="relative z-10 flex flex-col justify-between gap-4 px-5 py-6 sm:px-8 sm:py-7 md:min-h-[12.5rem] max-w-[36rem]">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[var(--edge-strong)] bg-[var(--surface-glass)] px-3 py-1 font-medium text-[var(--ink)] tabular-nums backdrop-blur-md">
              <Thermometer className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
              {weather.tempC}°C
              <span className="text-[var(--edge-strong)]">·</span>
              <Droplets className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
              {weather.humidity}%
              <span className="hidden min-[380px]:inline text-[var(--ink-soft)] font-normal">
                · {weather.district}
              </span>
            </span>

            <button
              type="button"
              onClick={onRefreshWeather}
              disabled={weatherLoading}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[var(--edge-strong)] bg-[var(--surface-glass)] px-3 py-1.5 text-xs font-medium text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--ink)] backdrop-blur-md cursor-pointer transition-colors"
              title="向香港天文台讀取最新實時氣溫及濕度"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${weatherLoading ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              {weatherLoading ? "同步中…" : "更新天文台"}
            </button>
          </div>

          <div>
            <h1 className="atelier-display m-0 text-[clamp(1.85rem,1.35rem+1.5vw,2.65rem)] leading-[1.12] text-[var(--ink)]">
              今日噴邊支？
            </h1>
            <p className="mt-2 mb-0 text-[13.5px] sm:text-sm text-[var(--ink-muted)] leading-relaxed max-w-[30rem]">
              {isPublic
                ? perfumes.length > 0
                  ? `按香港即時氣候、穿搭色系與場合禮儀，為你由 ${activeCount} 支可用香水中策展今日首選。`
                  : "按即時氣候、穿搭色系與場合禮儀策展今日用香。先加入幾支你的愛香即可開始。"
                : `按香港即時氣候、173cm 美式穿搭色系同病房／Gym 禮儀，由你 ${activeCount} 支香櫃中精選今日首噴。`}
            </p>
          </div>

          {(!isPublic || hasPlanned || weatherError) && (
            <div className="flex flex-wrap items-center gap-3 text-xs">
              {(!isPublic || hasPlanned) && (
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--edge)] bg-[var(--surface-glass)] px-3 py-1 text-[var(--ink-muted)] select-none backdrop-blur-md">
                  <input
                    type="checkbox"
                    checked={includePlanned}
                    onChange={(e) => onTogglePlanned(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[var(--accent)]"
                  />
                  <span>{isPublic ? "計埋預定願望清單" : "計埋日本預定 LV 2 支"}</span>
                </label>
              )}
              {weatherError && (
                <span className="text-[var(--warn-ink)]">
                  {weatherError}（已改用下方預設／手動氣溫）
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Controls column (work) */}
      <div className="work flex flex-col gap-4">
        {/* 1. Occasion selector */}
        <div className="atelier-card rounded-2xl p-4 sm:p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3.5">
            <h2 className="atelier-display m-0 text-lg text-[var(--ink)]">
              今日場合
            </h2>
            <span className="text-xs text-[var(--ink-soft)]">
              {occasionMeta.description}
            </span>
          </div>
          <div className="grid grid-cols-1 min-[340px]:grid-cols-2 sm:grid-cols-3 gap-2">
            {occasionsList.map((item) => {
              const active = item.id === occasion;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeOccasion(item.id)}
                  aria-pressed={active}
                  className={`rounded-xl border px-3 py-2.5 text-left text-[13.5px] transition-all cursor-pointer ${
                    active
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--ink)] font-semibold shadow-[0_2px_10px_-4px_rgba(28,83,74,0.3)]"
                      : "border-[var(--edge)] bg-[var(--paper)]/55 text-[var(--ink-muted)] hover:border-[var(--edge-strong)] hover:bg-[var(--surface)] hover:text-[var(--ink)]"
                  }`}
                >
                  {item.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Outfit palette selector with live fabric swatches */}
        <div className="atelier-card rounded-2xl p-4 sm:p-5">
          <h2 className="atelier-display m-0 mb-3.5 text-lg text-[var(--ink)]">
            {isPublic ? "今日穿搭色系" : "今日美式穿搭色系"}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {OUTFIT_PALETTES.map((item) => {
              const active = item.id === palette;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangePalette(item.id)}
                  aria-pressed={active}
                  className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition-all cursor-pointer ${
                    active
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] shadow-[0_2px_10px_-4px_rgba(28,83,74,0.28)]"
                      : "border-[var(--edge)] bg-[var(--paper)]/55 hover:border-[var(--edge-strong)] hover:bg-[var(--surface)]"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-semibold text-[var(--ink)]">
                      {item.label}
                    </div>
                    <div className="text-xs text-[var(--ink-soft)] truncate mt-0.5">
                      {item.sublabel}
                    </div>
                  </div>
                  <div
                    className="flex shrink-0 items-center -space-x-1.5"
                    aria-hidden="true"
                  >
                    {item.swatches.map((hex) => (
                      <span
                        key={hex}
                        className="inline-block h-4.5 w-4.5 rounded-full border-2 border-[var(--surface)] shadow-xs"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Climate fine-tuning */}
        <div className="atelier-card rounded-2xl p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
            <h2 className="atelier-display m-0 text-lg text-[var(--ink)] inline-flex items-center gap-2">
              <CloudSun className="h-4 w-4 text-[var(--brass)]" aria-hidden="true" />
              氣候與濕度微調
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {WEATHER_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    onChangeWeather({
                      tempC: preset.tempC,
                      humidity: preset.humidity,
                      district: preset.label,
                      source: "preset",
                    })
                  }
                  className="rounded-full border border-[var(--edge)] bg-[var(--surface-subtle)] px-2.5 py-1 text-[11.5px] text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--ink)] cursor-pointer transition-colors"
                >
                  {preset.label} {preset.tempC}°C
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <label className="flex flex-col gap-1">
              <span className="flex justify-between text-xs text-[var(--ink-muted)]">
                <span>氣溫</span>
                <strong className="tabular-nums text-[var(--ink)]">
                  {weather.tempC}°C
                </strong>
              </span>
              <input
                type="range"
                min={8}
                max={36}
                value={weather.tempC}
                onChange={(e) =>
                  onChangeWeather({
                    ...weather,
                    tempC: Number(e.target.value),
                    source: "manual",
                  })
                }
                className="h-8 w-full cursor-pointer"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="flex justify-between text-xs text-[var(--ink-muted)]">
                <span>相對濕度</span>
                <strong className="tabular-nums text-[var(--ink)]">
                  {weather.humidity}%
                </strong>
              </span>
              <input
                type="range"
                min={30}
                max={98}
                value={weather.humidity}
                onChange={(e) =>
                  onChangeWeather({
                    ...weather,
                    humidity: Number(e.target.value),
                    source: "manual",
                  })
                }
                className="h-8 w-full cursor-pointer"
              />
            </label>
          </div>
          <p className="mt-3 mb-0 text-xs text-[var(--ink-muted)] leading-relaxed border-t border-[var(--edge)] pt-3">
            {result.weatherTip}
          </p>
        </div>

        {/* Explicit exclusions disclosure */}
        {result.excludedCount > 0 && (
          <div className="atelier-inset rounded-2xl px-4 py-3 text-xs text-[var(--ink-muted)]">
            <button
              type="button"
              onClick={() => setShowExclusions((v) => !v)}
              className="flex w-full items-center justify-between text-left font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
            >
              <span>
                已自動排除 {result.excludedCount} 支唔適合「{occasionMeta.shortLabel} /{" "}
                {weather.tempC}°C」嘅香水
              </span>
              <span className="underline text-[var(--accent)]">
                {showExclusions ? "收起" : "睇名單"}
              </span>
            </button>
            {showExclusions && (
              <p className="mt-2 mb-0 leading-relaxed text-[var(--ink-soft)]">
                {result.excludedLabels.join("、")}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Decision & Scent Showcase Column (detail) */}
      <div className="detail flex flex-col gap-4">
        {occasionMeta.etiquetteBanner && (
          <div
            role="status"
            className="rounded-2xl border px-4 py-3.5 text-sm shadow-xs"
            style={{
              backgroundColor:
                occasionMeta.etiquetteBanner.level === "warning"
                  ? "var(--warn-bg)"
                  : "var(--accent-soft)",
              borderColor:
                occasionMeta.etiquetteBanner.level === "warning"
                  ? "var(--warn-edge)"
                  : "var(--edge)",
              color:
                occasionMeta.etiquetteBanner.level === "warning"
                  ? "var(--warn-ink)"
                  : "var(--ink)",
            }}
          >
            <div className="flex items-start gap-2 font-semibold">
              <AlertTriangle
                className="h-4 w-4 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{occasionMeta.etiquetteBanner.title}</span>
            </div>
            <p className="mt-1 mb-0 text-xs opacity-90 leading-relaxed">
              {occasionMeta.etiquetteBanner.detail}
            </p>
          </div>
        )}

        {lastUndoLabel && (
          <div
            role="status"
            className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--edge)] px-4 py-3 text-sm"
            style={{ backgroundColor: "var(--ok-bg)", color: "var(--ok-ink)" }}
          >
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
              {lastUndoLabel}
            </span>
            <button
              type="button"
              onClick={onUndoLastLog}
              className="inline-flex items-center gap-1 text-xs font-semibold underline cursor-pointer shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              復原
            </button>
          </div>
        )}

        {/* Signature Illuminated Top Pick Showcase Card */}
        {result.topPick ? (
          <article
            className="atelier-card-elevated relative overflow-hidden rounded-[1.5rem] p-5 sm:p-6"
            style={{
              backgroundImage: `radial-gradient(circle at 86% 14%, ${topAura} 0%, transparent 56%)`,
            }}
          >
            {/* Flacon + Editorial Title Pair */}
            <div className="flex items-center gap-4 sm:gap-5">
              {/* Sculpted Glass Flacon on Travertine Plinth */}
              <button
                type="button"
                onClick={() => onInspectPerfume(result.topPick!.perfume.id)}
                title="查看香櫃詳情與餘量"
                className="group relative flex shrink-0 flex-col items-center justify-end rounded-2xl border border-[var(--edge)] bg-[var(--paper)]/75 px-3 pt-3 pb-2.5 cursor-pointer transition-transform hover:-translate-y-0.5"
              >
                <PerfumeFlacon
                  brand={result.topPick.perfume.brand}
                  name={result.topPick.perfume.name}
                  concentration={result.topPick.perfume.concentration}
                  family={result.topPick.perfume.scentoFamily}
                  notes={getPerfumeFlatNotes(result.topPick.perfume)}
                  category={result.topPick.perfume.category}
                  bottleMl={result.topPick.perfume.bottleMl}
                  remainingMl={result.topPick.perfume.remainingMl}
                  imageUrl={result.topPick.perfume.imageUrl}
                  fragranticaId={result.topPick.perfume.fragranticaId}
                  size="md"
                  sprayBurstKey={sprayBurstKey}
                />
                <span className="atelier-shelf-plank mt-1" aria-hidden="true" />
              </button>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="atelier-kicker">
                    今日首選 · {result.topPick.perfume.brand}
                  </span>
                  <button
                    type="button"
                    onClick={() => onInspectPerfume(result.topPick!.perfume.id)}
                    className="inline-flex items-center gap-0.5 text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
                  >
                    香櫃詳情
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                <h2 className="atelier-display mt-1 mb-0 text-[1.65rem] sm:text-[1.9rem] text-[var(--ink)] leading-[1.14]">
                  {result.topPick.perfume.name}
                </h2>

                {result.topPick.perfume.category === "planned" && (
                  <div className="mt-1 text-xs font-medium text-[var(--warn-ink)]">
                    {isPublic ? "預定願望清單" : "日本預定分裝（尚未實入手）"}
                  </div>
                )}

                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--ink-muted)] tabular-nums">
                  <span className="rounded-md bg-[var(--surface-subtle)] px-2 py-0.5 font-medium text-[var(--ink)]">
                    {result.topPick.perfume.concentration}
                  </span>
                  <span>
                    餘 {result.topPick.perfume.remainingMl} /{" "}
                    {result.topPick.perfume.bottleMl} ml
                  </span>
                  <span>留香 {result.topPick.perfume.longevity}</span>
                  {result.topPick.perfume.fragranticaRef && (
                    <span className="font-semibold text-[var(--brass)]">
                      {result.topPick.perfume.fragranticaRef.toFixed(2)}★
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Spray Ritual Bar */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--edge)] bg-[var(--surface-subtle)]/85 px-4 py-3">
              <div>
                <div className="text-[11px] text-[var(--ink-soft)]">建議噴數與落點</div>
                <div className="mt-0.5 text-sm font-semibold text-[var(--ink)]">
                  {result.topPick.sprayAdvice}
                </div>
              </div>
              {topPalette && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--edge)] bg-[var(--surface)] px-2.5 py-1 text-[11px] text-[var(--ink-muted)]">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: topPalette.dotColor }}
                    aria-hidden="true"
                  />
                  {topPalette.labelZh}
                </span>
              )}
            </div>

            {result.topPick.perfume.accords && result.topPick.perfume.accords.length > 0 && (
              <div className="mt-4">
                <MainAccords accords={result.topPick.perfume.accords} compact />
              </div>
            )}

            {/* Editorial Curatorial Rationale */}
            <div className="mt-4 flex flex-col gap-3.5 text-sm">
              <div>
                <div className="text-xs text-[var(--ink-soft)]">點解揀呢支</div>
                <p className="m-0 mt-1 text-[13.5px] text-[var(--ink)] leading-relaxed">
                  {result.topPick.reasons.join(" · ")} —{" "}
                  {result.topPick.perfume.imagery}
                </p>
              </div>

              {/* Architectural Tiered Olfactory Pyramid */}
              <div>
                <div className="text-xs text-[var(--ink-soft)] mb-2">
                  三調香材結構
                </div>
                <OlfactoryPyramid
                  pyramid={result.topPick.perfume.pyramid}
                  family={result.topPick.perfume.scentoFamily}
                  name={result.topPick.perfume.name}
                  compact
                />
              </div>

              <div className="rounded-xl border border-[var(--edge)] bg-[var(--paper)]/70 px-3.5 py-2.5">
                <div className="text-[11px] text-[var(--ink-soft)]">
                  {isPublic ? "建議穿搭風格" : "配襯 173cm 美式穿搭"}
                </div>
                <div className="mt-0.5 text-xs text-[var(--ink)] leading-relaxed">
                  {result.topPick.perfume.outfitFormula}
                </div>
              </div>
            </div>

            {/* Primary Action Ritual */}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                className="ts-button flex-1 sm:flex-none"
                onClick={() => onLogWear(result.topPick!.perfume, occasion)}
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                記錄今日噴咗（扣 0.3 ml）
              </button>
              {result.topPick.perfume.scentoUrl && (
                <a
                  href={result.topPick.perfume.scentoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-[var(--ink-muted)] hover:text-[var(--accent)] underline"
                >
                  {result.topPick.perfume.scentoUrl.includes("fragrantica.com")
                    ? "Fragrantica 原頁"
                    : "Scento 驗證三調"}
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          </article>
        ) : perfumes.length === 0 && isPublic && onAddPerfume && onLoadStarters ? (
          <PublicQuickAddCard
            onAddPerfume={onAddPerfume}
            onLoadStarters={onLoadStarters}
            onJumpToScanner={onOpenScanner}
          />
        ) : (
          <div className="atelier-card rounded-2xl p-5 text-sm text-[var(--ink-muted)]">
            {isPublic
              ? "目前香櫃入面冇符合呢個場合兼有餘量嘅香水。試下轉另一個場合，或者去「我的香櫃」加入更多香水。"
              : "目前冇符合條件兼有餘量嘅香水。試下開啟「計埋日本預定 LV 2 支」或者去香櫃補返餘量。"}
          </div>
        )}

        {/* Secondary Curated Row: Alternative Flacon + Matching Layering Pair */}
        <div className="grid grid-cols-1 gap-3.5">
          {result.alternative && (
            <div className="atelier-card rounded-2xl p-4">
              <div className="flex items-center gap-3.5">
                <button
                  type="button"
                  onClick={() =>
                    onInspectPerfume(result.alternative!.perfume.id)
                  }
                  className="shrink-0 cursor-pointer transition-transform hover:-translate-y-0.5"
                  aria-label={`查看 ${result.alternative.perfume.name} 詳情`}
                >
                  <PerfumeFlacon
                    brand={result.alternative.perfume.brand}
                    name={result.alternative.perfume.name}
                    concentration={result.alternative.perfume.concentration}
                    family={result.alternative.perfume.scentoFamily}
                    notes={getPerfumeFlatNotes(result.alternative.perfume)}
                    category={result.alternative.perfume.category}
                    bottleMl={result.alternative.perfume.bottleMl}
                    remainingMl={result.alternative.perfume.remainingMl}
                    imageUrl={result.alternative.perfume.imageUrl}
                    fragranticaId={result.alternative.perfume.fragranticaId}
                    size="xs"
                  />
                </button>
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] text-[var(--ink-soft)]">
                    備選單噴 · {result.alternative.perfume.brand}
                  </div>
                  <div className="atelier-display mt-0.5 text-lg text-[var(--ink)] leading-snug">
                    {result.alternative.perfume.name}
                  </div>
                  <p className="mt-1 mb-0 text-xs text-[var(--ink-muted)] leading-relaxed">
                    {result.alternative.sprayAdvice} ·{" "}
                    {result.alternative.perfume.imagery}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onLogWear(result.alternative!.perfume, occasion)
                    }
                    className="ts-button-secondary !min-h-8 !px-2.5 !py-1 !text-xs"
                  >
                    噴呢支
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onInspectPerfume(result.alternative!.perfume.id)
                    }
                    className="ts-button-secondary !min-h-8 !px-2.5 !py-1 !text-xs"
                  >
                    睇三調
                  </button>
                </div>
              </div>
            </div>
          )}

          {result.matchingRecipe && (() => {
            const rBase = findPerfume(result.matchingRecipe.baseId);
            const rTop = findPerfume(result.matchingRecipe.topId);
            return (
              <div className="atelier-card rounded-2xl p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="inline-flex items-center gap-1.5 text-[11px] text-[var(--accent)] font-semibold tracking-wide">
                      <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                      今日合適疊噴組合
                    </div>
                    <div className="atelier-display mt-0.5 text-lg text-[var(--ink)] leading-snug">
                      {result.matchingRecipe.nickname}
                    </div>
                    <div className="mt-1 text-xs text-[var(--ink-muted)]">
                      底：{rBase?.name ?? result.matchingRecipe.baseId} → 面：
                      {rTop?.name ?? result.matchingRecipe.topId}
                    </div>
                    <p className="mt-1.5 mb-0 text-xs text-[var(--ink-soft)] leading-relaxed">
                      {result.matchingRecipe.result}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenRecipe(result.matchingRecipe!.id)}
                    className="ts-button-secondary !min-h-8 !px-3 !py-1 !text-xs shrink-0"
                  >
                    去疊噴
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      </div>
    </section>
  );
}
