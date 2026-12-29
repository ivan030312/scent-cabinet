import { getScentPalette } from "../lib/scentVisuals";
import type { NotePyramid } from "../types";

interface OlfactoryPyramidProps {
  pyramid: NotePyramid;
  family?: string;
  name?: string;
  isLinear?: boolean;
  flatNotes?: string[];
  compact?: boolean;
}

const TIERS = [
  {
    key: "top" as const,
    zh: "前調",
    en: "TOP",
    horizon: "0–15m",
    widthClass: "sm:w-[76%] sm:mx-auto",
  },
  {
    key: "heart" as const,
    zh: "中調",
    en: "HEART",
    horizon: "1–4h",
    widthClass: "sm:w-[88%] sm:mx-auto",
  },
  {
    key: "base" as const,
    zh: "基調",
    en: "BASE",
    horizon: "4–10h",
    widthClass: "sm:w-full",
  },
];

export function OlfactoryPyramid({
  pyramid,
  family,
  name,
  isLinear = false,
  flatNotes,
  compact = false,
}: OlfactoryPyramidProps) {
  const allNotes = flatNotes ?? [
    ...pyramid.top,
    ...pyramid.heart,
    ...pyramid.base,
  ];
  const palette = getScentPalette(family, allNotes, name);

  if (isLinear) {
    return (
      <div className="atelier-inset rounded-xl p-3.5">
        <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--ink-soft)] mb-2">
          <span className="font-medium text-[var(--ink-muted)]">
            線性結構 · LINEAR CHORD
          </span>
          <span className="tabular-nums">全時段同步釋放</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {allNotes.map((note) => (
            <span key={note} className="atelier-note-chip">
              <span
                className="h-1.5 w-1.5 rounded-full shrink-0"
                style={{ backgroundColor: palette.dotColor }}
                aria-hidden="true"
              />
              {note}
            </span>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={`flex flex-col ${compact ? "gap-1.5" : "gap-2"}`}>
      {TIERS.map((tier, idx) => {
        const notes = pyramid[tier.key];
        return (
          <div
            key={tier.key}
            className={`${compact ? "w-full" : tier.widthClass} atelier-inset rounded-xl ${
              compact ? "px-3 py-2" : "px-3.5 py-2.5"
            } transition-colors`}
          >
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-2">
                <span
                  className="inline-block h-1.5 w-1.5 rounded-full"
                  style={{
                    backgroundColor:
                      idx === 0
                        ? palette.juiceTop
                        : idx === 1
                        ? palette.dotColor
                        : palette.juiceBottom,
                  }}
                  aria-hidden="true"
                />
                <span className="text-[11px] font-semibold text-[var(--ink)]">
                  {tier.zh}
                </span>
                <span className="text-[10px] tracking-[0.14em] text-[var(--ink-soft)]">
                  {tier.en}
                </span>
              </div>
              <span className="text-[10px] tabular-nums text-[var(--ink-soft)]">
                {tier.horizon}
              </span>
            </div>

            {notes.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {notes.map((n) => (
                  <span key={`${tier.key}-${n}`} className="atelier-note-chip">
                    {n}
                  </span>
                ))}
              </div>
            ) : (
              <span className="text-xs text-[var(--ink-soft)]">—</span>
            )}
          </div>
        );
      })}
    </div>
  );
}
