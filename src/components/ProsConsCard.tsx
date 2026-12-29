import { AlertTriangle, Check } from "lucide-react";

interface ProsConsCardProps {
  pros: string[];
  cons: string[];
  title?: string;
  subtitle?: string;
  compact?: boolean;
}

export function ProsConsCard({
  pros,
  cons,
  title = "實測口碑 · 優點與留意",
  subtitle,
  compact = false,
}: ProsConsCardProps) {
  if (pros.length === 0 && cons.length === 0) return null;

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="text-[11px] font-semibold tracking-[0.12em] uppercase text-[var(--ink-soft)]">
          {title}
        </div>
        {subtitle && (
          <span className="text-[11px] text-[var(--ink-soft)]">{subtitle}</span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* PROS Column */}
        <div className="rounded-xl border border-[var(--edge)] bg-[var(--paper)]/75 p-3.5">
          <div className="flex items-center gap-2 mb-2.5">
            <span
              className="inline-flex h-5 w-5 items-center justify-center rounded-full"
              style={{
                backgroundColor: "var(--ok-bg)",
                color: "var(--ok-ink)",
              }}
              aria-hidden="true"
            >
              <Check className="h-3 w-3 stroke-[2.5]" />
            </span>
            <span className="text-xs font-semibold tracking-[0.08em] uppercase text-[var(--ink)]">
              PROS · 優點
            </span>
          </div>
          <ul className={`m-0 list-none p-0 flex flex-col ${compact ? "gap-1.5" : "gap-2"}`}>
            {pros.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2 text-xs leading-relaxed text-[var(--ink)]"
              >
                <span
                  className="mt-1.5 h-1.5 w-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: "var(--ok-ink)" }}
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* CONS Column */}
        <div className="rounded-xl border border-[var(--edge)] bg-[var(--paper)]/75 p-3.5">
          <div className="flex items-center gap-2 mb-2.5">
            <span
              className="inline-flex h-5 w-5 items-center justify-center rounded-full"
              style={{
                backgroundColor: "var(--warn-bg)",
                color: "var(--warn-ink)",
              }}
              aria-hidden="true"
            >
              <AlertTriangle className="h-3 w-3 stroke-[2.2]" />
            </span>
            <span className="text-xs font-semibold tracking-[0.08em] uppercase text-[var(--ink)]">
              CONS · 留意位
            </span>
          </div>
          <ul className={`m-0 list-none p-0 flex flex-col ${compact ? "gap-1.5" : "gap-2"}`}>
            {cons.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2 text-xs leading-relaxed text-[var(--ink-muted)]"
              >
                <span
                  className="mt-1.5 h-1.5 w-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: "var(--warn-ink)" }}
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

/**
 * Generates truthful, data-grounded pros & watch-outs for any of the 24,256 Fragrantica perfumes
 * using real rating/votes, accords, pyramid structure, HK climate fit, and cabinet overlap.
 */
export function buildScannerProsCons(params: {
  rating?: number;
  votes?: number;
  accords?: string[];
  notes: string[];
  family: string;
  maxOverlapPct: number;
  fillsGapTitle?: string;
}): { pros: string[]; cons: string[] } {
  const { rating, votes, accords = [], notes, family, maxOverlapPct, fillsGapTitle } = params;
  const joined = `${accords.join(" ")} ${notes.join(" ")} ${family}`.toLowerCase();
  const pros: string[] = [];
  const cons: string[] = [];

  if (rating && rating >= 4.25) {
    pros.push(
      `Fragrantica 社群高口碑 ${rating.toFixed(2)}★${votes ? `（${votes.toLocaleString()} 人評分）` : ""}`
    );
  } else if (rating && rating >= 3.95) {
    pros.push(
      `Fragrantica 評分穩健 ${rating.toFixed(2)}★${votes ? `（${votes.toLocaleString()} 人評）` : ""}`
    );
  }

  if (fillsGapTitle) {
    pros.push(`精準補位你香櫃嘅「${fillsGapTitle}」空缺`);
  } else if (maxOverlapPct < 38) {
    pros.push(`同現有香櫃重疊度僅 ${maxOverlapPct}%，辨識度高唔易撞味`);
  }

  if (joined.includes("citrus") || joined.includes("tea") || joined.includes("aquatic") || joined.includes("mint")) {
    pros.push("清爽透氣結構，香港春夏濕熱天氣都極易駕馭");
  } else if (joined.includes("wood") || joined.includes("sandalwood") || joined.includes("cedar")) {
    pros.push("木質骨架沉穩耐聞，四季冷氣室與約會皆有質感");
  } else if (joined.includes("amber") || joined.includes("vanilla") || joined.includes("oud")) {
    pros.push("秋冬深邃氣場強，留香與包覆感通常比清新調更持久");
  } else {
    pros.push(`主香調以 ${accords.slice(0, 2).join(" / ") || family} 為主，層次鮮明`);
  }

  // Honest watch-outs
  if (maxOverlapPct >= 62) {
    cons.push(`與現有香櫃重疊度高達 ${maxOverlapPct}%，買整支前建議先試分裝`);
  } else if (maxOverlapPct >= 42) {
    cons.push(`與部分現有收藏有 ${maxOverlapPct}% 相似香材，留意係咪真係需要同系升級`);
  }

  if (joined.includes("oud") || joined.includes("leather") || joined.includes("tobacco") || joined.includes("vanilla") || joined.includes("amber")) {
    cons.push("香港 28°C+ 濕熱正午容易焗促，較適合秋冬、冷氣室內或晚間使用");
  } else if (joined.includes("citrus") || joined.includes("neroli") || joined.includes("aquatic")) {
    cons.push("柑橘／清爽前調揮發較快，實際留香時間建議上身實測再決定容量");
  }

  if (votes && votes < 300) {
    cons.push(`社群樣本數較少（${votes} 評），極小眾／新款建議先專櫃試紙同上皮`);
  } else {
    cons.push("實際擴散與貼膚變化因人而異，建議點擊上方連結睇埋 Fragrantica 原頁最新留言");
  }

  return { pros: pros.slice(0, 3), cons: cons.slice(0, 3) };
}
