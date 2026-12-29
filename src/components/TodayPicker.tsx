import { useState } from "react";
import {
  AlertTriangle,
  Check,
  CloudSun,
  Droplets,
  ExternalLink,
  Layers,
  RefreshCw,
  RotateCcw,
  Thermometer,
} from "lucide-react";
import {
  getOccasions,
  OUTFIT_PALETTES,
  WEATHER_PRESETS,
} from "../data/occasions";
import { recommendScents } from "../lib/recommender";
import type {
  LayeringRecipe,
  OccasionId,
  OutfitPalette,
  Perfume,
  WeatherState,
} from "../types";
import { PublicQuickAddCard } from "./PublicQuickAddCard";

interface TodayPickerProps {
  isPublic?: boolean;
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

  return (
    <section className="ts-spotlight" aria-label="今日揀香工作台">
      <div className="title">
        <h1 className="ts-title m-0 text-[clamp(1.35rem,1.1rem+0.8vw,1.8rem)] leading-tight text-[var(--ink)]">
          今日噴邊支？
        </h1>
        <p className="mt-1.5 text-sm text-[var(--ink-muted)] font-normal">
          {isPublic
            ? perfumes.length > 0
              ? `按香港即時氣溫濕度、今日穿搭色系同場合禮儀，由你 ${activeCount} 支可用香水中篩出首選。`
              : "按即時氣溫濕度、穿搭色系同場合禮儀幫你揀香。先加入幾支你擁有嘅香水即可開始！"
            : `按香港即時氣溫濕度、173cm 美式穿搭色系同病房／Gym 禮儀，由你 ${activeCount} 支可用香水中篩出首選。`}
        </p>
      </div>

      {/* Scope bar: Weather + LV planned switch */}
      <div className="scope flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[var(--edge)] bg-[var(--surface)] px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink)] tabular-nums">
            <Thermometer className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            {weather.tempC}°C
          </span>
          <span className="inline-flex items-center gap-1 text-[var(--ink-muted)] tabular-nums">
            <Droplets className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            {weather.humidity}%
          </span>
          <span className="text-xs text-[var(--ink-soft)]">
            {weather.source === "hko_live"
              ? `${weather.district}${weather.updatedAt ? ` · ${weather.updatedAt}` : ""}`
              : weather.source === "preset"
              ? `預設：${weather.district}`
              : "手動微調"}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRefreshWeather}
            disabled={weatherLoading}
            className="ts-button-secondary !min-h-8 !px-2.5 !py-1 !text-xs"
            title="向香港天文台讀取最新實時氣溫及濕度"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${weatherLoading ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            {weatherLoading ? "讀取中…" : "更新天文台"}
          </button>
          {(!isPublic || hasPlanned) && (
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[var(--ink-muted)] select-none">
              <input
                type="checkbox"
                checked={includePlanned}
                onChange={(e) => onTogglePlanned(e.target.checked)}
                className="h-4 w-4 accent-[var(--accent)]"
              />
              {isPublic ? "計埋預定清單" : "計埋日本 LV 2 支"}
            </label>
          )}
        </div>
        {weatherError && (
          <p className="w-full text-xs text-[var(--warn-ink)] m-0">
            {weatherError}（已改用下方預設／手動氣溫，揀香功能照常運作）
          </p>
        )}
      </div>

      {/* Controls column (work) */}
      <div className="work flex flex-col gap-5">
        {/* 1. Occasion selector */}
        <div className="rounded-xl border border-[var(--edge)] bg-[var(--surface)] p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
            <h2 className="m-0 text-sm font-semibold text-[var(--ink)]">
              揀今日場合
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
                  className={`rounded-lg border px-3 py-2 text-left text-sm transition-colors cursor-pointer ${
                    active
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--ink)] font-semibold"
                      : "border-[var(--edge)] bg-[var(--surface)] text-[var(--ink-muted)] hover:border-[var(--edge-strong)] hover:text-[var(--ink)]"
                  }`}
                >
                  {item.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Outfit palette selector with live swatches */}
        <div className="rounded-xl border border-[var(--edge)] bg-[var(--surface)] p-4">
          <h2 className="m-0 mb-3 text-sm font-semibold text-[var(--ink)]">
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
                  className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                    active
                      ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                      : "border-[var(--edge)] bg-[var(--surface)] hover:border-[var(--edge-strong)]"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[var(--ink)]">
                      {item.label}
                    </div>
                    <div className="text-xs text-[var(--ink-soft)] truncate">
                      {item.sublabel}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center -space-x-1" aria-hidden="true">
                    {item.swatches.map((hex) => (
                      <span
                        key={hex}
                        className="inline-block h-4 w-4 rounded-full border border-black/15"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Weather quick presets & manual tuning */}
        <div className="rounded-xl border border-[var(--edge)] bg-[var(--surface)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="m-0 text-sm font-semibold text-[var(--ink)] inline-flex items-center gap-1.5">
              <CloudSun className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              氣溫與濕度微調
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
                  className="rounded-md border border-[var(--edge)] bg-[var(--surface-subtle)] px-2 py-1 text-xs text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--ink)] cursor-pointer"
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
                <strong className="tabular-nums text-[var(--ink)]">{weather.tempC}°C</strong>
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
                className="h-8 w-full cursor-pointer accent-[var(--accent)]"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="flex justify-between text-xs text-[var(--ink-muted)]">
                <span>相對濕度</span>
                <strong className="tabular-nums text-[var(--ink)]">{weather.humidity}%</strong>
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
                className="h-8 w-full cursor-pointer accent-[var(--accent)]"
              />
            </label>
          </div>
          <p className="mt-3 mb-0 text-xs text-[var(--ink-muted)] leading-relaxed">
            {result.weatherTip}
          </p>
        </div>

        {/* Explicit exclusions disclosure (per workspace guide: label exclusions) */}
        {result.excludedCount > 0 && (
          <div className="rounded-xl border border-[var(--edge)] bg-[var(--surface-subtle)] px-4 py-3 text-xs text-[var(--ink-muted)]">
            <button
              type="button"
              onClick={() => setShowExclusions((v) => !v)}
              className="flex w-full items-center justify-between text-left font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
            >
              <span>
                已自動排除 {result.excludedCount} 支唔適合「{occasionMeta.shortLabel} / {weather.tempC}°C」嘅香水
              </span>
              <span className="underline">{showExclusions ? "收起" : "睇名單"}</span>
            </button>
            {showExclusions && (
              <p className="mt-2 mb-0 leading-relaxed text-[var(--ink-soft)]">
                {result.excludedLabels.join("、")}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Decision & Evidence column (detail) */}
      <div className="detail flex flex-col gap-4">
        {occasionMeta.etiquetteBanner && (
          <div
            role="status"
            className="rounded-xl border px-4 py-3 text-sm"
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
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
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
            className="flex items-center justify-between gap-3 rounded-xl border border-[var(--edge)] px-3.5 py-2.5 text-sm"
            style={{ backgroundColor: "var(--ok-bg)", color: "var(--ok-ink)" }}
          >
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
              {lastUndoLabel}
            </span>
            <button
              type="button"
              onClick={onUndoLastLog}
              className="inline-flex items-center gap-1 text-xs font-semibold underline cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              復原
            </button>
          </div>
        )}

        {/* Enlarged Top Pick Decision Card */}
        {result.topPick ? (
          <article className="rounded-2xl border border-[var(--edge-strong)] bg-[var(--surface)] p-5 shadow-xs">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-[var(--accent)]">
                  今日首選 · {result.topPick.perfume.brand}
                  {result.topPick.perfume.category === "planned"
                    ? isPublic
                      ? "（預定願望清單）"
                      : "（日本預定分裝）"
                    : ""}
                </div>
                <h2 className="ts-title mt-1 mb-0 text-2xl text-[var(--ink)] leading-snug">
                  {result.topPick.perfume.name}
                </h2>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--ink-muted)] tabular-nums">
                  <span>{result.topPick.perfume.concentration}</span>
                  <span>
                    餘 {result.topPick.perfume.remainingMl} /{" "}
                    {result.topPick.perfume.bottleMl} ml
                  </span>
                  <span>留香 {result.topPick.perfume.longevity}</span>
                  {result.topPick.perfume.fragranticaRef && (
                    <span>參考 {result.topPick.perfume.fragranticaRef.toFixed(2)}★</span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onInspectPerfume(result.topPick!.perfume.id)}
                className="ts-button-secondary !min-h-8 !px-2.5 !py-1 !text-xs shrink-0"
              >
                香櫃詳情
              </button>
            </div>

            {/* Spray advice highlighted clearly */}
            <div className="mt-4 rounded-xl bg-[var(--surface-subtle)] px-3.5 py-3">
              <div className="text-xs text-[var(--ink-soft)]">建議噴數與位置</div>
              <div className="mt-0.5 text-sm font-semibold text-[var(--ink)]">
                {result.topPick.sprayAdvice}
              </div>
            </div>

            {/* Evidence list */}
            <dl className="mt-4 grid gap-2.5 text-sm">
              <div>
                <dt className="text-xs text-[var(--ink-soft)]">點解揀呢支</dt>
                <dd className="m-0 mt-0.5 text-[var(--ink)]">
                  {result.topPick.reasons.join(" · ")} — {result.topPick.perfume.imagery}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--ink-soft)]">核心三調</dt>
                <dd className="m-0 mt-0.5 text-xs text-[var(--ink-muted)] leading-relaxed">
                  <strong className="text-[var(--ink)]">前：</strong>
                  {result.topPick.perfume.pyramid.top.join(", ")} ·{" "}
                  <strong className="text-[var(--ink)]">中：</strong>
                  {result.topPick.perfume.pyramid.heart.join(", ")} ·{" "}
                  <strong className="text-[var(--ink)]">後：</strong>
                  {result.topPick.perfume.pyramid.base.join(", ")}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--ink-soft)]">
                  {isPublic ? "建議穿搭風格" : "配襯 173cm 美式穿搭"}
                </dt>
                <dd className="m-0 mt-0.5 text-xs text-[var(--ink-muted)]">
                  {result.topPick.perfume.outfitFormula}
                </dd>
              </div>
            </dl>

            {/* Primary action button (.ts-button) */}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                className="ts-button flex-1 sm:flex-none"
                onClick={() => onLogWear(result.topPick!.perfume, occasion)}
              >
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
          <div className="rounded-xl border border-[var(--edge)] bg-[var(--surface)] p-5 text-sm text-[var(--ink-muted)]">
            {isPublic
              ? "目前香櫃入面冇符合呢個場合兼有餘量嘅香水。試下轉另一個場合，或者去「我的香櫃」加入更多香水。"
              : "目前冇符合條件兼有餘量嘅香水。試下開啟「計埋日本 LV 2 支」或者去香櫃補返餘量。"}
          </div>
        )}

        {/* Secondary row: Alternative + Matching Layering */}
        <div className="grid grid-cols-1 gap-3">
          {result.alternative && (
            <div className="rounded-xl border border-[var(--edge)] bg-[var(--surface)] p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs text-[var(--ink-soft)]">
                    備選單噴 · {result.alternative.perfume.brand}
                  </div>
                  <div className="mt-0.5 text-base font-semibold text-[var(--ink)]">
                    {result.alternative.perfume.name}
                  </div>
                  <p className="mt-1 mb-0 text-xs text-[var(--ink-muted)]">
                    {result.alternative.sprayAdvice} · {result.alternative.perfume.imagery}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() => onLogWear(result.alternative!.perfume, occasion)}
                    className="ts-button-secondary !min-h-8 !px-2.5 !py-1 !text-xs"
                  >
                    噴呢支
                  </button>
                  <button
                    type="button"
                    onClick={() => onInspectPerfume(result.alternative!.perfume.id)}
                    className="ts-button-secondary !min-h-8 !px-2.5 !py-1 !text-xs"
                  >
                    睇三調
                  </button>
                </div>
              </div>
            </div>
          )}

          {result.matchingRecipe && (
            <div className="rounded-xl border border-[var(--edge)] bg-[var(--surface)] p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="inline-flex items-center gap-1.5 text-xs text-[var(--accent)] font-medium">
                    <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                    今日合適疊噴組合
                  </div>
                  <div className="mt-0.5 text-base font-semibold text-[var(--ink)]">
                    {result.matchingRecipe.nickname}
                  </div>
                  <p className="mt-1 mb-0 text-xs text-[var(--ink-muted)]">
                    底：{findPerfume(result.matchingRecipe.baseId)?.name ?? result.matchingRecipe.baseId}
                    {" → "}面：{findPerfume(result.matchingRecipe.topId)?.name ?? result.matchingRecipe.topId}
                  </p>
                  <p className="mt-1 mb-0 text-xs text-[var(--ink-soft)]">
                    {result.matchingRecipe.result}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenRecipe(result.matchingRecipe!.id)}
                  className="ts-button-secondary !min-h-8 !px-2.5 !py-1 !text-xs shrink-0"
                >
                  開疊噴步驟
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
