import type { NotePyramid } from "../types";

interface OlfactoryPyramidProps {
  pyramid: NotePyramid;
  family?: string;
  name?: string;
  isLinear?: boolean;
  flatNotes?: string[];
  compact?: boolean;
}

type BotanicalKind =
  | "bergamot"
  | "orange"
  | "lemon"
  | "grapefruit"
  | "tea"
  | "neroli"
  | "rose"
  | "osmanthus"
  | "floral"
  | "mint"
  | "fig"
  | "fruit"
  | "spice"
  | "pepper"
  | "wood"
  | "oud"
  | "smoke"
  | "resin"
  | "vanilla"
  | "moss"
  | "musk"
  | "marine"
  | "iris"
  | "leather";

function classifyNote(note: string): BotanicalKind {
  const n = note.toLowerCase();
  if (n.includes("tea") || n.includes("oolong") || n.includes("matcha") || n.includes("mate")) return "tea";
  if (n.includes("bergamot") || n.includes("citron") || n.includes("lime") || n.includes("yuzu")) return "bergamot";
  if (n.includes("orange") || n.includes("mandarin") || n.includes("tangerine") || n.includes("clementine")) return "orange";
  if (n.includes("lemon") || n.includes("litsea") || n.includes("verbena")) return "lemon";
  if (n.includes("grapefruit") || n.includes("pomelo")) return "grapefruit";
  if (n.includes("neroli") || n.includes("blossom") || n.includes("jasmine") || n.includes("lily") || n.includes("tuberose") || n.includes("magnolia") || n.includes("gardenia")) return "neroli";
  if (n.includes("rose") || n.includes("peony") || n.includes("geranium")) return "rose";
  if (n.includes("osmanthus") || n.includes("mimosa") || n.includes("ylang") || n.includes("honeysuckle")) return "osmanthus";
  if (n.includes("iris") || n.includes("orris") || n.includes("violet") || n.includes("lavender") || n.includes("heliotrope")) return "iris";
  if (n.includes("mint") || n.includes("basil") || n.includes("sage") || n.includes("petitgrain") || n.includes("cypress") || n.includes("rosemary") || n.includes("green") || n.includes("leaf") || n.includes("herbal") || n.includes("grass") || n.includes("bamboo") || n.includes("artemisia") || n.includes("pine")) return "mint";
  if (n.includes("fig")) return "fig";
  if (n.includes("pear") || n.includes("apple") || n.includes("peach") || n.includes("plum") || n.includes("berry") || n.includes("cassis") || n.includes("currant") || n.includes("coconut") || n.includes("melon") || n.includes("pineapple") || n.includes("cherry") || n.includes("apricot") || n.includes("raspberry")) return "fruit";
  if (n.includes("pepper") || n.includes("pink pepper") || n.includes("coriander") || n.includes("juniper")) return "pepper";
  if (n.includes("ginger") || n.includes("cardamom") || n.includes("cinnamon") || n.includes("nutmeg") || n.includes("clove") || n.includes("saffron") || n.includes("anise") || n.includes("spic")) return "spice";
  if (n.includes("oud") || n.includes("agarwood")) return "oud";
  if (n.includes("smoke") || n.includes("incense") || n.includes("olibanum") || n.includes("frankincense") || n.includes("birch") || n.includes("tobacco")) return "smoke";
  if (n.includes("vanilla") || n.includes("tonka") || n.includes("caramel") || n.includes("honey") || n.includes("praline") || n.includes("cacao") || n.includes("chocolate") || n.includes("almond") || n.includes("coffee")) return "vanilla";
  if (n.includes("amber") || n.includes("benzoin") || n.includes("myrrh") || n.includes("labdanum") || n.includes("resin") || n.includes("elemi") || n.includes("balsam") || n.includes("ambroxan") || n.includes("ambrette")) return "resin";
  if (n.includes("moss") || n.includes("oakmoss") || n.includes("earth") || n.includes("patchouli") || n.includes("vetiver")) return "moss";
  if (n.includes("leather") || n.includes("suede") || n.includes("castoreum")) return "leather";
  if (n.includes("sea") || n.includes("salt") || n.includes("marine") || n.includes("water") || n.includes("aquatic") || n.includes("ozon") || n.includes("mineral") || n.includes("aldehyd")) return "marine";
  if (n.includes("musk") || n.includes("cashmeran") || n.includes("iso e") || n.includes("soap") || n.includes("cotton") || n.includes("clean") || n.includes("hedione")) return "musk";
  if (n.includes("wood") || n.includes("cedar") || n.includes("sandal") || n.includes("guaiac") || n.includes("hinoki") || n.includes("rosewood") || n.includes("mahogany") || n.includes("driftwood")) return "wood";
  return "floral";
}

function BotanicalGlyph({ kind }: { kind: BotanicalKind }) {
  switch (kind) {
    case "bergamot":
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8" aria-hidden="true">
          <circle cx="19" cy="20" r="9.5" fill="#D4DC59" />
          <circle cx="19" cy="20" r="7.5" fill="#E6ED7C" />
          <path d="M18 11 C15 6, 9 6, 8 10 C12 11, 15 12, 18 11 Z" fill="#5A9A4E" />
          <circle cx="15" cy="17" r="1.8" fill="#FAFBE2" fillOpacity="0.8" />
        </svg>
      );
    case "orange":
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8" aria-hidden="true">
          <circle cx="18" cy="19" r="10" fill="#EA8532" />
          <circle cx="18" cy="19" r="8" fill="#F9B55A" />
          <path d="M18 11 L18 27 M10 19 L26 19 M12.5 13.5 L23.5 24.5 M23.5 13.5 L12.5 24.5" stroke="#FFF4DF" strokeWidth="1.2" />
          <circle cx="18" cy="19" r="1.8" fill="#FFF4DF" />
        </svg>
      );
    case "lemon":
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8" aria-hidden="true">
          <ellipse cx="18" cy="19" rx="11" ry="8.2" transform="rotate(-18 18 19)" fill="#F3D94B" />
          <ellipse cx="18" cy="19" rx="8.5" ry="6" transform="rotate(-18 18 19)" fill="#FBF094" />
          <path d="M25 12 C28 9, 31 10, 30 13 C28 14, 26 13.5, 25 12 Z" fill="#5A9A4E" />
        </svg>
      );
    case "grapefruit":
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8" aria-hidden="true">
          <circle cx="18" cy="19" r="10" fill="#F0B96B" />
          <circle cx="18" cy="19" r="8.2" fill="#FFF2DC" />
          <circle cx="18" cy="19" r="6.8" fill="#E8726B" />
          <path d="M18 12.2 L18 25.8 M11.2 19 L24.8 19" stroke="#FFF2DC" strokeWidth="1.1" />
        </svg>
      );
    case "tea":
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8" aria-hidden="true">
          <path d="M18 28 C10 24, 9 13, 17 7 C22 13, 23 22, 18 28 Z" fill="#4E8E49" />
          <path d="M18 28 C25 25, 28 16, 24 10 C19 14, 17 21, 18 28 Z" fill="#78B86A" />
          <path d="M17.5 11 L18 28" stroke="#E2F4DC" strokeWidth="1.1" strokeLinecap="round" />
        </svg>
      );
    case "neroli":
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8" aria-hidden="true">
          <path d="M9 24 C12 20, 15 21, 17 26 C13 27, 10 26, 9 24 Z" fill="#5D9A52" />
          <path d="M27 24 C24 20, 21 21, 19 26 C23 27, 26 26, 27 24 Z" fill="#4B8542" />
          <circle cx="18" cy="11.5" r="4.2" fill="#FAF8F2" stroke="#DCD5C7" strokeWidth="0.9" />
          <circle cx="24" cy="16" r="4.2" fill="#FAF8F2" stroke="#DCD5C7" strokeWidth="0.9" />
          <circle cx="21.5" cy="22.5" r="4.2" fill="#FAF8F2" stroke="#DCD5C7" strokeWidth="0.9" />
          <circle cx="14.5" cy="22.5" r="4.2" fill="#FAF8F2" stroke="#DCD5C7" strokeWidth="0.9" />
          <circle cx="12" cy="16" r="4.2" fill="#FAF8F2" stroke="#DCD5C7" strokeWidth="0.9" />
          <circle cx="18" cy="17.5" r="2.8" fill="#E8B84A" />
        </svg>
      );
    case "rose":
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8" aria-hidden="true">
          <circle cx="18" cy="18" r="9.5" fill="#D5667B" />
          <circle cx="18" cy="18" r="6.8" fill="#E5899B" />
          <path d="M14 18 C14 14.5, 22 14.5, 22 18 C22 21, 16 21, 16 18 C16 16.5, 19.5 16.5, 19.5 18" stroke="#9E3349" strokeWidth="1.3" fill="none" strokeLinecap="round" />
          <path d="M11 26 C14 25, 16 26, 17 29 C13 29, 11 28, 11 26 Z" fill="#5A9150" />
        </svg>
      );
    case "osmanthus":
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8" aria-hidden="true">
          <g fill="#EFA842">
            <circle cx="14" cy="14" r="3" />
            <circle cx="22" cy="13" r="2.8" />
            <circle cx="18" cy="20" r="3.2" />
            <circle cx="11" cy="21" r="2.5" />
            <circle cx="24" cy="21" r="2.6" />
          </g>
          <g fill="#FCE09B">
            <circle cx="14" cy="14" r="1.2" />
            <circle cx="22" cy="13" r="1.1" />
            <circle cx="18" cy="20" r="1.2" />
          </g>
          <path d="M17 26 L18 22 M13 27 C15 24, 21 24, 23 27" stroke="#5A8F4E" strokeWidth="1.5" fill="none" strokeLinecap="round" />
        </svg>
      );
    case "iris":
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8" aria-hidden="true">
          <path d="M18 7 C22 11, 22 17, 18 20 C14 17, 14 11, 18 7 Z" fill="#8C74B8" />
          <path d="M10 17 C13 14, 17 16, 18 22 C13 23, 9 21, 10 17 Z" fill="#A993CE" />
          <path d="M26 17 C23 14, 19 16, 18 22 C23 23, 27 21, 26 17 Z" fill="#A993CE" />
          <path d="M18 20 L18 29" stroke="#5D8C54" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case "mint":
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8" aria-hidden="true">
          <path d="M18 28 C10 25, 8 15, 16 8 C22 12, 23 21, 18 28 Z" fill="#469666" />
          <path d="M18 28 C25 26, 28 19, 25 13 C20 15, 18 21, 18 28 Z" fill="#6BB884" />
          <path d="M16.5 11 L18 28 M14 17 L17.5 19 M21 19 L18 22" stroke="#DDF4E5" strokeWidth="1" strokeLinecap="round" />
        </svg>
      );
    case "fig":
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8" aria-hidden="true">
          <path d="M18 8 C21 12, 26 16, 26 21.5 C26 26, 22.5 28.5, 18 28.5 C13.5 28.5, 10 26, 10 21.5 C10 16, 15 12, 18 8 Z" fill="#6F4F70" />
          <path d="M18 13 C20 16, 23 18.5, 23 22 C23 24.8, 20.8 26.2, 18 26.2 C15.2 26.2, 13 24.8, 13 22 C13 18.5, 16 16, 18 13 Z" fill="#D57380" />
          <circle cx="16.5" cy="21.5" r="0.9" fill="#FBE5C8" />
          <circle cx="19.5" cy="22.5" r="0.9" fill="#FBE5C8" />
          <circle cx="18" cy="19.2" r="0.9" fill="#FBE5C8" />
        </svg>
      );
    case "fruit":
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8" aria-hidden="true">
          <path d="M18 12 C23 12, 27 16, 26 22 C25 26.5, 21.5 28.5, 18 28.5 C14.5 28.5, 11 26.5, 10 22 C9 16, 13 12, 18 12 Z" fill="#E38B63" />
          <path d="M18 12 C18 9, 20 7.5, 22 7" stroke="#6E4E34" strokeWidth="1.5" fill="none" strokeLinecap="round" />
          <path d="M18 11 C15 8, 11 8.5, 11 11.5 C13.5 12.2, 16 12, 18 11 Z" fill="#639D58" />
        </svg>
      );
    case "pepper":
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8" aria-hidden="true">
          <circle cx="14" cy="17" r="4.2" fill="#5D4D4A" />
          <circle cx="22.5" cy="15.5" r="3.8" fill="#C96F75" />
          <circle cx="19" cy="23" r="4.4" fill="#3D3432" />
          <circle cx="12.8" cy="15.8" r="1.1" fill="#A69996" />
          <circle cx="21.3" cy="14.3" r="1.1" fill="#F0B5B9" />
          <circle cx="17.8" cy="21.6" r="1.1" fill="#7D706C" />
        </svg>
      );
    case "spice":
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8" aria-hidden="true">
          <rect x="10" y="15" width="16" height="5.5" rx="2.7" transform="rotate(-24 18 18)" fill="#A86136" />
          <rect x="10" y="19" width="16" height="5" rx="2.5" transform="rotate(14 18 21)" fill="#C97F47" />
          <circle cx="23.5" cy="14" r="2.6" fill="#8C9B63" />
        </svg>
      );
    case "oud":
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8" aria-hidden="true">
          <path d="M9 24 L14 11 L26 13 L23 26 Z" fill="#5B3524" />
          <path d="M12 22 L16 14 L22 15 L20 23 Z" fill="#875237" />
          <path d="M14 19 L21 17" stroke="#361E14" strokeWidth="1.2" />
        </svg>
      );
    case "smoke":
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8" aria-hidden="true">
          <path d="M15 28 C12 23, 21 20, 17 14 C14 10, 19 8, 21 7" stroke="#6E6B73" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d="M20 28 C18 24, 24 21, 22 16 C20 13, 23 11, 24 10" stroke="#9D99A3" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </svg>
      );
    case "vanilla":
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8" aria-hidden="true">
          <path d="M12 27 C16 22, 20 16, 25 10" stroke="#5E3C24" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <circle cx="15" cy="14" r="3.4" fill="#F5E4A4" />
          <circle cx="19" cy="17" r="3.2" fill="#FBF0C4" />
          <circle cx="13" cy="18" r="3" fill="#F5E4A4" />
          <circle cx="16" cy="16.5" r="1.5" fill="#C98A3A" />
        </svg>
      );
    case "resin":
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8" aria-hidden="true">
          <polygon points="18,8 26,14 24,25 13,27 9,18" fill="#C97D36" />
          <polygon points="18,10 23,15 21,22 14,23 12,17" fill="#E8AE62" />
          <polygon points="16,13 20,15 18,18 14,17" fill="#FCE0A6" fillOpacity="0.85" />
        </svg>
      );
    case "moss":
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8" aria-hidden="true">
          <path d="M9 24 C9 18, 14 15, 18 17 C21 14, 27 17, 27 24 Z" fill="#6F8A5B" />
          <circle cx="14" cy="20" r="3.2" fill="#89A473" />
          <circle cx="21" cy="19" r="3.6" fill="#5A7248" />
          <rect x="8" y="24" width="20" height="3.5" rx="1.5" fill="#7D6957" />
        </svg>
      );
    case "leather":
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8" aria-hidden="true">
          <rect x="9" y="10" width="18" height="16" rx="3.5" fill="#8A573B" />
          <rect x="11.5" y="12.5" width="13" height="11" rx="2" fill="none" stroke="#E2C0A4" strokeWidth="1" strokeDasharray="2 1.8" />
        </svg>
      );
    case "marine":
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8" aria-hidden="true">
          <path d="M7 17 Q12.5 12 18 17 T29 17" stroke="#539BB5" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d="M7 23 Q12.5 18 18 23 T29 23" stroke="#85C2D8" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <circle cx="15" cy="11.5" r="1.5" fill="#B5DFEC" />
          <circle cx="22" cy="12" r="1.2" fill="#B5DFEC" />
        </svg>
      );
    case "musk":
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8" aria-hidden="true">
          <circle cx="14" cy="20" r="6" fill="#E6DFD5" />
          <circle cx="22" cy="20" r="5.5" fill="#EFEAE2" />
          <circle cx="18" cy="16" r="6.5" fill="#F8F5F0" stroke="#DDD4C7" strokeWidth="0.8" />
        </svg>
      );
    case "wood":
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8" aria-hidden="true">
          <rect x="8" y="13" width="20" height="11" rx="2.5" fill="#A77950" />
          <ellipse cx="26" cy="18.5" rx="3.2" ry="5.5" fill="#D5B28D" />
          <ellipse cx="26" cy="18.5" rx="1.5" ry="2.6" fill="none" stroke="#8F633E" strokeWidth="0.9" />
          <path d="M11 16.5 L21 16.5 M11 20.5 L20 20.5" stroke="#845B38" strokeWidth="1" strokeLinecap="round" />
        </svg>
      );
    case "floral":
    default:
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8" aria-hidden="true">
          <circle cx="18" cy="12" r="4" fill="#E8B4BE" />
          <circle cx="23.5" cy="17.5" r="4" fill="#E8B4BE" />
          <circle cx="18" cy="23" r="4" fill="#E8B4BE" />
          <circle cx="12.5" cy="17.5" r="4" fill="#E8B4BE" />
          <circle cx="18" cy="17.5" r="2.6" fill="#E5BE5C" />
        </svg>
      );
  }
}

const TIERS = [
  { key: "top" as const, zh: "前調", en: "TOP NOTES", horizon: "0–15m" },
  { key: "heart" as const, zh: "中調", en: "MIDDLE NOTES", horizon: "1–4h" },
  { key: "base" as const, zh: "基調", en: "BASE NOTES", horizon: "4–10h" },
];

function NoteSpecimenTile({ note, compact }: { note: string; compact?: boolean }) {
  const kind = classifyNote(note);
  return (
    <div
      className={`flex flex-col items-center text-center ${
        compact ? "w-[4.25rem]" : "w-[4.9rem]"
      }`}
    >
      <div
        className={`flex items-center justify-center rounded-xl border border-[var(--edge)] bg-[#FAF8F4] shadow-[0_1px_3px_rgba(24,18,12,0.06)] ${
          compact ? "h-10 w-10" : "h-12 w-12"
        }`}
      >
        <BotanicalGlyph kind={kind} />
      </div>
      <span className="mt-1.5 text-[11px] leading-[1.22] font-medium text-[var(--ink)] line-clamp-2">
        {note}
      </span>
    </div>
  );
}

export function OlfactoryPyramid({
  pyramid,
  isLinear = false,
  flatNotes,
  compact = false,
}: OlfactoryPyramidProps) {
  const allNotes = flatNotes ?? [
    ...pyramid.top,
    ...pyramid.heart,
    ...pyramid.base,
  ];

  if (isLinear) {
    return (
      <div className="rounded-2xl border border-[var(--edge)] bg-[var(--surface-subtle)]/55 p-4 text-center">
        <div className="text-[11px] font-semibold tracking-[0.12em] uppercase text-[var(--ink-soft)] mb-3">
          線性香調 · LINEAR NOTES
        </div>
        <div className="flex flex-wrap items-start justify-center gap-3">
          {allNotes.map((note) => (
            <NoteSpecimenTile key={note} note={note} compact={compact} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[var(--edge)] bg-[var(--surface-subtle)]/50 px-3.5 py-4 flex flex-col gap-4">
      {TIERS.map((tier, idx) => {
        const notes = pyramid[tier.key];
        return (
          <div key={tier.key} className="flex flex-col items-center">
            {idx > 0 && (
              <div
                className="mb-3.5 h-px w-full max-w-[18rem] bg-[var(--edge)]"
                aria-hidden="true"
              />
            )}
            <div className="flex items-center gap-2 mb-2.5">
              <span className="text-[11px] font-semibold text-[var(--ink)]">
                {tier.zh}
              </span>
              <span className="text-[10px] tracking-[0.14em] uppercase text-[var(--ink-soft)]">
                {tier.en}
              </span>
              <span className="text-[10px] tabular-nums text-[var(--ink-soft)]">
                · {tier.horizon}
              </span>
            </div>

            {notes.length > 0 ? (
              <div
                className={`flex flex-wrap items-start justify-center ${
                  compact ? "gap-2.5" : "gap-3.5"
                }`}
              >
                {notes.map((n) => (
                  <NoteSpecimenTile
                    key={`${tier.key}-${n}`}
                    note={n}
                    compact={compact}
                  />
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
