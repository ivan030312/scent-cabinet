import { useState } from "react";
import { Check, Copy, Download, RotateCcw, Trash2, Upload, X } from "lucide-react";
import { OCCASIONS } from "../data/occasions";
import { exportAsMarkdown, type PersistedState } from "../lib/storage";
import type { Perfume, WearLogEntry } from "../types";

interface BackupModalProps {
  state: PersistedState;
  onClose: () => void;
  onImportState: (next: PersistedState) => void;
  onResetAll: () => void;
  onDeleteLog: (logId: string) => void;
}

export function BackupModal({
  state,
  onClose,
  onImportState,
  onResetAll,
  onDeleteLog,
}: BackupModalProps) {
  const [copiedMd, setCopiedMd] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const findPerfume = (id: string): Perfume | undefined =>
    state.perfumes.find((p) => p.id === id);

  const occasionLabel = (id: WearLogEntry["occasion"]) =>
    OCCASIONS.find((o) => o.id === id)?.shortLabel ?? id;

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl max-h-[85vh] overflow-y-auto rounded-2xl border border-[var(--edge-strong)] bg-[var(--surface)] p-5 flex flex-col gap-5 shadow-lg">
        <div className="flex items-center justify-between gap-2">
          <h2 id="backup-modal-title" className="ts-title m-0 text-lg text-[var(--ink)]">
            穿香紀錄與備份同步
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉"
            className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Data portability between iPhone & PC / Antigravity */}
        <div className="rounded-xl border border-[var(--edge)] bg-[var(--paper)] p-4 flex flex-col gap-3">
          <div className="text-xs text-[var(--ink-muted)] leading-relaxed">
            所有餘量修改、自訂疊噴同穿香紀錄都自動儲存喺呢部裝置瀏覽器（localStorage）。換裝置或想貼返畀 Antigravity 更新 `perfume-wardrobe` skill，可以用下面掣一鍵匯出：
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleDownloadJson}
              className="ts-button-secondary !text-xs"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              下載 JSON 備份
            </button>
            <label className="ts-button-secondary !text-xs cursor-pointer">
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
              className="ts-button-secondary !text-xs"
            >
              {copiedMd ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[var(--ok-ink)]" aria-hidden="true" />
                  已複製 Markdown
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  複製 Markdown 同步 Skill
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
          <h3 className="m-0 mb-2.5 text-sm font-semibold text-[var(--ink)]">
            最近穿香紀錄（{state.wearLogs.length} 次）
          </h3>
          {state.wearLogs.length === 0 ? (
            <p className="m-0 text-xs text-[var(--ink-soft)]">
              暫時未有穿香紀錄。去「今日揀香」或「疊噴實驗室」撳「記錄今日噴咗」就會自動記低兼扣餘量。
            </p>
          ) : (
            <div className="flex flex-col gap-2 max-h-60 overflow-y-auto pr-1">
              {state.wearLogs.slice(0, 30).map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[var(--edge)] bg-[var(--paper)] px-3 py-2 text-xs"
                >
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
                  <button
                    type="button"
                    onClick={() => onDeleteLog(log.id)}
                    aria-label="刪除此紀錄"
                    className="p-1 text-[var(--ink-soft)] hover:text-[var(--danger-ink)] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Safe Reset */}
        <div className="flex items-center justify-between gap-3 border-t border-[var(--edge)] pt-3 text-xs">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1 text-[var(--danger-ink)] hover:underline cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              重設返預設 24 支香櫃
            </button>
          ) : (
            <div className="flex items-center gap-2">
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
                className="rounded-md bg-[var(--danger-ink)] px-2.5 py-1 text-white font-medium cursor-pointer"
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
          <span className="text-[var(--ink-soft)]">Scent Cabinet · PWA</span>
        </div>
      </div>
    </div>
  );
}
