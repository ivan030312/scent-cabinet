import { useMemo, useState } from "react";
import {
  BarChart3,
  Check,
  Copy,
  Download,
  ExternalLink,
  RotateCcw,
  Share2,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { getOccasions } from "../data/occasions";
import { getPerfumeFlatNotes, getScentPalette } from "../lib/scentVisuals";
import {
  exportAsMarkdown,
  getPublicShareUrl,
  type PersistedState,
} from "../lib/storage";
import type { Perfume, WearLogEntry } from "../types";

interface BackupModalProps {
  isPublic?: boolean;
  state: PersistedState;
  onClose: () => void;
  onImportState: (next: PersistedState) => void;
  onResetAll: () => void;
  onDeleteLog: (logId: string) => void;
}

export function BackupModal({
  isPublic = false,
  state,
  onClose,
  onImportState,
  onResetAll,
  onDeleteLog,
}: BackupModalProps) {
  const [copiedMd, setCopiedMd] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const shareUrl = getPublicShareUrl();
  const occasionsList = getOccasions(isPublic);

  const findPerfume = (id: string): Perfume | undefined =>
    state.perfumes.find((p) => p.id === id);

  const occasionLabel = (id: WearLogEntry["occasion"]) =>
    occasionsList.find((o) => o.id === id)?.shortLabel ?? id;

  const analytics = useMemo(() => {
    const counts = new Map<string, number>();
    let totalMlLogged = 0;
    for (const log of state.wearLogs) {
      totalMlLogged += log.mlUsed;
      for (const pid of log.perfumeIds) {
        counts.set(pid, (counts.get(pid) ?? 0) + 1);
      }
    }
    const topWorn = Array.from(counts.entries())
      .map(([id, count]) => ({ perfume: findPerfume(id), id, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);

    const owned = state.perfumes.filter((p) => p.category !== "planned");
    const wornIds = new Set(counts.keys());
    const unwornCount = owned.filter((p) => !wornIds.has(p.id)).length;

    const warmSeasonCount = state.perfumes.filter(
      (p) => p.seasons.includes("summer") || p.seasons.includes("spring")
    ).length;
    const coolSeasonCount = state.perfumes.filter(
      (p) => p.seasons.includes("winter") || p.seasons.includes("autumn")
    ).length;

    // Historical bottle dents (bottleMl - remainingMl) to show real usage even before first app log
    const biggestDents = owned
      .map((p) => ({
        perfume: p,
        usedMl: Math.round((p.bottleMl - p.remainingMl) * 10) / 10,
      }))
      .filter((x) => x.usedMl > 0)
      .sort((a, b) => b.usedMl - a.usedMl)
      .slice(0, 3);

    return {
      totalMlLogged: Math.round(totalMlLogged * 10) / 10,
      topWorn,
      unwornCount,
      ownedCount: owned.length,
      warmSeasonCount,
      coolSeasonCount,
      biggestDents,
    };
  }, [state.perfumes, state.wearLogs]);

  function handleDownloadJson() {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `scent-cabinet-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleCopyMarkdown() {
    const md = exportAsMarkdown(state.perfumes);
    try {
      await navigator.clipboard.writeText(md);
      setCopiedMd(true);
      window.setTimeout(() => setCopiedMd(false), 2500);
    } catch {
      setImportError("瀏覽器未能自動複製剪貼簿，請改用 JSON 備份下載。");
    }
  }

  async function handleCopyShareUrl() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 2500);
    } catch {
      setImportError("未能自動複製網址，請直接手動複製上方連結。");
    }
  }

  function handleFileImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as PersistedState;
        if (!Array.isArray(parsed.perfumes) || parsed.perfumes.length === 0) {
          throw new Error("JSON 檔案未包含有效的 perfumes 清單。");
        }
        onImportState({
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
          theme: parsed.theme === "dark" ? "dark" : "light",
        });
        onClose();
      } catch (err) {
        setImportError(
          err instanceof Error ? err.message : "未能讀取此 JSON 檔案。"
        );
      }
    };
    reader.readAsText(file);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="backup-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-md p-3 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="atelier-card-elevated atelier-enter w-full max-w-xl max-h-[86vh] overflow-y-auto rounded-[1.5rem] p-5 sm:p-6 flex flex-col gap-5">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--edge)] pb-3.5">
          <div className="min-w-0">
            <div className="atelier-kicker mb-0.5">Archive & Insights</div>
            <h2
              id="backup-modal-title"
              className="atelier-display m-0 text-2xl leading-tight text-[var(--ink)]"
            >
              穿香統計、紀錄與備份
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉"
            className="rounded-full border border-[var(--edge)] bg-[var(--surface-subtle)] p-2 text-[var(--ink-muted)] hover:border-[var(--edge-strong)] hover:text-[var(--ink)] cursor-pointer transition-colors"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Wear Analytics Summary */}
        <div className="atelier-inset rounded-2xl p-4 flex flex-col gap-3.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]">
            <BarChart3
              className="h-4 w-4"
              style={{ color: "color-mix(in srgb, var(--brass) 82%, var(--ink))" }}
              aria-hidden="true"
            />
            香櫃實戰統計
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs tabular-nums">
            <div
              className="rounded-xl bg-[var(--surface)] p-3 border border-[var(--edge)] border-t-2"
              style={{ borderTopColor: "var(--brass)" }}
            >
              <div className="text-[11px] text-[var(--ink-soft)]">已記錄穿香</div>
              <div className="atelier-display mt-1 text-2xl leading-none text-[var(--ink)]">
                {state.wearLogs.length} 次
              </div>
              <div className="mt-1 text-[11px] text-[var(--ink-soft)]">
                消耗 {analytics.totalMlLogged} ml
              </div>
            </div>
            <div
              className="rounded-xl bg-[var(--surface)] p-3 border border-[var(--edge)] border-t-2"
              style={{ borderTopColor: "var(--accent)" }}
            >
              <div className="text-[11px] text-[var(--ink-soft)]">春夏 vs 秋冬</div>
              <div className="atelier-display mt-1 text-2xl leading-none text-[var(--ink)]">
                {analytics.warmSeasonCount} / {analytics.coolSeasonCount} 支
              </div>
              <div className="mt-1 text-[11px] text-[var(--ink-soft)]">
                可跨季覆蓋
              </div>
            </div>
            <div
              className="rounded-xl bg-[var(--surface)] p-3 border border-[var(--edge)] border-t-2"
              style={{ borderTopColor: "var(--brass)" }}
            >
              <div className="text-[11px] text-[var(--ink-soft)]">本 App 未記錄</div>
              <div className="atelier-display mt-1 text-2xl leading-none text-[var(--ink)]">
                {analytics.unwornCount} / {analytics.ownedCount} 支
              </div>
              <div className="mt-1 text-[11px] text-[var(--ink-soft)]">
                等輪替開齋
              </div>
            </div>
          </div>

          {analytics.topWorn.length > 0 ? (
            <div className="text-xs">
              <div className="text-[var(--ink-soft)] mb-1.5">近期最常噴 Top 3</div>
              <div className="flex flex-wrap gap-2">
                {analytics.topWorn.map((item) => {
                  const dot = item.perfume
                    ? getScentPalette(
                        item.perfume.scentoFamily,
                        getPerfumeFlatNotes(item.perfume),
                        item.perfume.name
                      ).dotColor
                    : "var(--brass)";
                  return (
                    <span
                      key={item.id}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--edge)] bg-[var(--surface)] px-3 py-1 text-[var(--ink)] tabular-nums"
                    >
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: dot }}
                        aria-hidden="true"
                      />
                      {item.perfume ? item.perfume.name : item.id} · {item.count} 次
                    </span>
                  );
                })}
              </div>
            </div>
          ) : (
            analytics.biggestDents.length > 0 && (
              <div className="text-xs">
                <div className="text-[var(--ink-soft)] mb-1.5">
                  歷史實打實消耗最多（按現有餘量推算）
                </div>
                <div className="flex flex-wrap gap-2">
                  {analytics.biggestDents.map((item) => {
                    const dot = getScentPalette(
                      item.perfume.scentoFamily,
                      getPerfumeFlatNotes(item.perfume),
                      item.perfume.name
                    ).dotColor;
                    return (
                      <span
                        key={item.perfume.id}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--edge)] bg-[var(--surface)] px-3 py-1 text-[var(--ink)] tabular-nums"
                      >
                        <span
                          className="h-2 w-2 rounded-full shrink-0"
                          style={{ backgroundColor: dot }}
                          aria-hidden="true"
                        />
                        {item.perfume.name} · 已用 {item.usedMl} ml
                      </span>
                    );
                  })}
                </div>
              </div>
            )
          )}
        </div>

        {/* Share universal blank link with friends */}
        <div
          className="rounded-2xl border p-4 flex flex-col gap-2.5"
          style={{
            backgroundColor: "var(--brass-soft)",
            borderColor: "color-mix(in srgb, var(--brass) 35%, var(--edge))",
          }}
        >
          <div
            className="flex items-center gap-1.5 text-xs font-semibold"
            style={{ color: "color-mix(in srgb, var(--brass) 82%, var(--ink))" }}
          >
            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            分享「朋友通用空白版」連結
          </div>
          <p className="m-0 text-xs text-[var(--ink-muted)] leading-relaxed">
            傳以下專屬連結俾朋友，佢哋打開會係乾淨通用版（由 24,256 支 Fragrantica 香水庫自建自己香櫃，唔會見到你個人設定同收藏，亦唔會互相干擾）：
          </p>
          <div className="rounded-xl border border-[var(--edge)] bg-[var(--surface)]/90 px-3 py-2 text-xs font-mono text-[var(--ink)] break-all">
            {shareUrl}
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={handleCopyShareUrl}
              className="ts-button !min-h-8 !rounded-full !px-3.5 !text-xs"
            >
              {copiedShare ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  已複製朋友分享連結
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  一鍵複製分享連結
                </>
              )}
            </button>
            <a
              href={shareUrl}
              target="_blank"
              rel="noreferrer"
              className="ts-button-secondary !min-h-8 !rounded-full !px-3.5 !text-xs"
            >
              新分頁預覽通用版
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Data portability between iPhone & PC */}
        <div className="atelier-card rounded-2xl p-4 flex flex-col gap-3">
          <div className="text-xs text-[var(--ink-muted)] leading-relaxed">
            {isPublic
              ? "你所有香櫃收藏、餘量、自訂疊噴同穿香紀錄都獨立儲存喺呢部裝置瀏覽器（支援離線打開）。換機或想備份，可一鍵匯出："
              : (
                <>
                  所有餘量修改、日本清單、自訂疊噴同穿香紀錄都自動儲存喺此裝置瀏覽器（支援離線打開）。換機或想貼返畀 Antigravity 同步{" "}
                  <code className="rounded bg-[var(--surface-subtle)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--ink)]">
                    perfume-wardrobe
                  </code>{" "}
                  skill，可一鍵匯出：
                </>
              )}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleDownloadJson}
              className="ts-button-secondary !rounded-full !text-xs"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              下載 JSON 備份
            </button>
            <label className="ts-button-secondary !rounded-full !text-xs cursor-pointer">
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              匯入 JSON
              <input
                type="file"
                accept="application/json"
                onChange={handleFileImport}
                className="sr-only"
              />
            </label>
            <button
              type="button"
              onClick={handleCopyMarkdown}
              className="ts-button-secondary !rounded-full !text-xs"
            >
              {copiedMd ? (
                <>
                  <Check
                    className="h-3.5 w-3.5 text-[var(--ok-ink)]"
                    aria-hidden="true"
                  />
                  已複製 Markdown
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  {isPublic ? "複製 Markdown 清單" : "複製 Markdown 同步 Skill"}
                </>
              )}
            </button>
          </div>
          {importError && (
            <p className="m-0 text-xs text-[var(--danger-ink)]">{importError}</p>
          )}
        </div>

        {/* Wear history */}
        <div>
          <h3 className="atelier-display m-0 mb-2.5 text-lg text-[var(--ink)]">
            最近穿香紀錄（{state.wearLogs.length} 次）
          </h3>
          {state.wearLogs.length === 0 ? (
            <p className="m-0 rounded-xl border border-[var(--edge)] bg-[var(--paper)] px-3.5 py-3 text-xs text-[var(--ink-soft)] leading-relaxed">
              暫時未有穿香紀錄。去「今日揀香」或「疊噴實驗室」撳「記錄今日噴咗」就會自動記低兼扣餘量。
            </p>
          ) : (
            <div className="flex flex-col gap-2 max-h-56 overflow-y-auto pr-1">
              {state.wearLogs.slice(0, 30).map((log) => {
                const primaryPerfume = log.perfumeIds
                  .map((id) => findPerfume(id))
                  .find(Boolean);
                const dotColor = primaryPerfume
                  ? getScentPalette(
                      primaryPerfume.scentoFamily,
                      getPerfumeFlatNotes(primaryPerfume),
                      primaryPerfume.name
                    ).dotColor
                  : "var(--brass)";
                return (
                  <div
                    key={log.id}
                    className="flex items-center justify-between gap-2.5 rounded-xl border border-[var(--edge)] bg-[var(--paper)] px-3 py-2.5 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/10"
                        style={{ backgroundColor: dotColor }}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="font-medium text-[var(--ink)] truncate">
                          {log.recipeNickname
                            ? `疊噴：${log.recipeNickname}`
                            : log.perfumeIds
                                .map((id) => {
                                  const p = findPerfume(id);
                                  return p ? `${p.brand} ${p.name}` : id;
                                })
                                .join(" + ")}
                        </div>
                        <div className="text-[11px] text-[var(--ink-soft)] tabular-nums">
                          {log.date} · {occasionLabel(log.occasion)}
                          {typeof log.tempC === "number" ? ` · ${log.tempC}°C` : ""} · 扣{" "}
                          {log.mlUsed} ml
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteLog(log.id)}
                      aria-label="刪除此紀錄"
                      className="rounded-full p-1.5 text-[var(--ink-soft)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-ink)] cursor-pointer transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Safe Reset */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--edge)] pt-3.5 text-xs">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 text-[var(--danger-ink)] hover:underline cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              {isPublic ? "清空本機香櫃資料" : "重設返預設 24 支香櫃"}
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[var(--danger-ink)] font-medium">
                確定清除本機修改並重設？
              </span>
              <button
                type="button"
                onClick={() => {
                  onResetAll();
                  setConfirmReset(false);
                  onClose();
                }}
                className="rounded-full bg-[var(--danger-ink)] px-3 py-1 text-white font-medium cursor-pointer"
              >
                確認重設
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="underline text-[var(--ink-muted)] cursor-pointer"
              >
                取消
              </button>
            </div>
          )}
          <span className="atelier-kicker !text-[10px]">
            Scent Cabinet · 離線 PWA
          </span>
        </div>
      </div>
    </div>
  );
}
