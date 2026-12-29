interface MainAccordsProps {
  accords?: string[];
  title?: string;
  compact?: boolean;
}

interface AccordStyle {
  bg: string;
  ink: string;
}

const ACCORD_PALETTE: Record<string, AccordStyle> = {
  citrus: { bg: "#F4EA58", ink: "#242107" },
  "white floral": { bg: "#EEF1F7", ink: "#232938" },
  green: { bg: "#3E8A49", ink: "#FFFFFF" },
  aromatic: { bg: "#79BCB0", ink: "#0E2A26" },
  "fresh spicy": { bg: "#A6D473", ink: "#1C2F0B" },
  fresh: { bg: "#BAE7EE", ink: "#103238" },
  earthy: { bg: "#7C7062", ink: "#FFFFFF" },
  amber: { bg: "#D89A6C", ink: "#2B1607" },
  smoky: { bg: "#AAA3AE", ink: "#1F1C22" },
  woody: { bg: "#8A603C", ink: "#FFFFFF" },
  musky: { bg: "#E0D6CE", ink: "#2B2420" },
  powdery: { bg: "#E6DCE6", ink: "#2D222E" },
  rose: { bg: "#DF8498", ink: "#2F0E16" },
  floral: { bg: "#ECA4B8", ink: "#33101B" },
  vanilla: { bg: "#F2DFAC", ink: "#2D230B" },
  sweet: { bg: "#E78C7E", ink: "#30110C" },
  oud: { bg: "#6F4334", ink: "#FAF4EE" },
  "warm spicy": { bg: "#C96A42", ink: "#FFFFFF" },
  "soft spicy": { bg: "#D9947A", ink: "#2D140B" },
  fruity: { bg: "#F2A265", ink: "#301704" },
  tropical: { bg: "#F6BE54", ink: "#2C1D04" },
  coconut: { bg: "#F1EAE0", ink: "#2D261D" },
  aquatic: { bg: "#89C9E4", ink: "#0B2938" },
  marine: { bg: "#317B9A", ink: "#FFFFFF" },
  ozonic: { bg: "#A9DCEB", ink: "#0D2B36" },
  leather: { bg: "#7C553D", ink: "#FFFFFF" },
  tobacco: { bg: "#845836", ink: "#FFFFFF" },
  iris: { bg: "#B9A5D1", ink: "#211630" },
  violet: { bg: "#A98EC9", ink: "#FFFFFF" },
  lavender: { bg: "#A69AD4", ink: "#1D1733" },
  patchouli: { bg: "#6D7A56", ink: "#FFFFFF" },
  mossy: { bg: "#6E8B5B", ink: "#FFFFFF" },
  herbal: { bg: "#78A972", ink: "#FFFFFF" },
  balsamic: { bg: "#B0724B", ink: "#FFFFFF" },
  aldehydic: { bg: "#DCE6EE", ink: "#1D2A36" },
  soapy: { bg: "#DFEDF2", ink: "#182D34" },
  clean: { bg: "#E2EFF2", ink: "#192D33" },
  animalic: { bg: "#8D705B", ink: "#FFFFFF" },
  salty: { bg: "#B8D6DD", ink: "#122C33" },
  mineral: { bg: "#B8C4CC", ink: "#1C242B" },
  metallic: { bg: "#B6BDC4", ink: "#1B2127" },
  honey: { bg: "#E3B448", ink: "#2A1F05" },
  caramel: { bg: "#C98548", ink: "#FFFFFF" },
  cinnamon: { bg: "#B8593A", ink: "#FFFFFF" },
  yellow: { bg: "#F4E276", ink: "#2A2406" },
  "yellow floral": { bg: "#F5E271", ink: "#292306" },
};

function getAccordStyle(accord: string): AccordStyle {
  const key = accord.trim().toLowerCase();
  if (ACCORD_PALETTE[key]) return ACCORD_PALETTE[key];
  for (const [k, style] of Object.entries(ACCORD_PALETTE)) {
    if (key.includes(k)) return style;
  }
  return { bg: "#CFC6B8", ink: "#231F1A" };
}

const WIDTH_STEPS = [100, 86, 77, 69, 63, 58, 54, 50, 46];

export function MainAccords({
  accords,
  title = "主香調分佈 · MAIN ACCORDS",
  compact = false,
}: MainAccordsProps) {
  if (!accords || accords.length === 0) return null;

  const list = accords.slice(0, compact ? 5 : 8);

  return (
    <div className="flex flex-col gap-1.5">
      <div className="text-[11px] font-semibold tracking-[0.12em] uppercase text-[var(--ink-soft)]">
        {title}
      </div>
      <div className="flex flex-col gap-[3px]">
        {list.map((accord, idx) => {
          const style = getAccordStyle(accord);
          const pct = WIDTH_STEPS[idx] ?? 46;
          return (
            <div
              key={`${accord}-${idx}`}
              className="flex items-center"
            >
              <div
                className="flex items-center justify-center rounded-r-full rounded-l-[4px] px-3 text-center font-medium tracking-[0.01em] transition-all"
                style={{
                  width: `${pct}%`,
                  minWidth: "6.5rem",
                  height: compact ? "1.35rem" : "1.55rem",
                  fontSize: compact ? "0.7rem" : "0.74rem",
                  backgroundColor: style.bg,
                  color: style.ink,
                  boxShadow: "inset 0 -1px 0 rgba(0,0,0,0.08)",
                }}
              >
                <span className="truncate">{accord}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
