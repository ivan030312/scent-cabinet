import { useEffect, useId, useState } from "react";
import {
  getBottleSilhouette,
  getCapFinish,
  getHouseMonogram,
  getScentPalette,
  type BottleSilhouette,
  type CapFinish,
} from "../lib/scentVisuals";
import type { BottleCategory } from "../types";

export function buildFragranticaImageUrl(id?: string | number): string | undefined {
  if (!id) return undefined;
  const clean = String(id).trim();
  if (!/^\d+$/.test(clean)) return undefined;
  return `https://fimgs.net/mdimg/perfume/375x500.${clean}.jpg`;
}

export function extractFragranticaIdFromUrl(url?: string): string | undefined {
  if (!url) return undefined;
  const m = url.match(/-(\d+)\.html(?:\?.*)?$/i);
  return m?.[1];
}

interface PerfumeFlaconProps {
  brand: string;
  name: string;
  concentration?: string;
  family?: string;
  notes?: string[];
  category?: BottleCategory;
  bottleMl?: number;
  remainingMl?: number;
  imageUrl?: string;
  fragranticaId?: string;
  size?: "xs" | "sm" | "md" | "lg";
  sprayBurstKey?: number;
  className?: string;
}

const CAP_GRADIENTS: Record<CapFinish, [string, string, string]> = {
  obsidian: ["#3B3834", "#1B1917", "#0F0E0D"],
  brass: ["#E5CA95", "#B88C4A", "#7A5826"],
  silver: ["#F0EFEA", "#C4C2BC", "#8E8B84"],
  wood: ["#8B6644", "#63452C", "#422C1B"],
};

const DIMENSIONS = {
  xs: { w: 44, h: 62 },
  sm: { w: 68, h: 94 },
  md: { w: 94, h: 128 },
  lg: { w: 126, h: 170 },
};

function renderBottleClipPath(shape: BottleSilhouette): string {
  switch (shape) {
    case "lv_cylinder":
      return "M24 44 C24 35, 36 33, 39 30 L61 30 C64 33, 76 35, 76 44 L76 134 C76 139, 72 142, 66 142 L34 142 C28 142, 24 139, 24 134 Z";
    case "oval_medallion":
      return "M20 66 C20 40, 32 33, 40 31 L60 31 C68 33, 80 40, 80 66 L80 112 C80 133, 68 142, 50 142 C32 142, 20 133, 20 112 Z";
    case "tall_apothecary":
      return "M25 46 C25 38, 34 34, 40 31 L60 31 C66 34, 75 38, 75 46 L75 135 C75 139, 71 142, 67 142 L33 142 C29 142, 25 139, 25 135 Z";
    case "decant_vial":
      return "M35 34 L65 34 L65 134 C65 139, 61 142, 56 142 L44 142 C39 142, 35 139, 35 134 Z";
    case "faceted_square":
    default:
      return "M19 46 C19 41, 23 38, 28 38 L40 38 L40 32 L60 32 L60 38 L72 38 C77 38, 81 41, 81 46 L81 134 C81 139, 77 142, 72 142 L28 142 C23 142, 19 139, 19 134 Z";
  }
}

export function PerfumeFlacon({
  brand,
  name,
  concentration = "EDP",
  family,
  notes,
  category = "full",
  bottleMl = 50,
  remainingMl = 50,
  imageUrl,
  fragranticaId,
  size = "md",
  sprayBurstKey = 0,
  className = "",
}: PerfumeFlaconProps) {
  const uid = useId().replace(/:/g, "");
  const palette = getScentPalette(family, notes, name);
  const resolvedImage = imageUrl || buildFragranticaImageUrl(fragranticaId);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [resolvedImage]);

  const { w, h } = DIMENSIONS[size];
  const isPlanned = category === "planned";

  // 1. REAL STUDIO BOTTLE PHOTOGRAPHY (Fragrantica 375x500 CDN + local Asian niche 375x500 studio photos)
  if (resolvedImage && !imgFailed) {
    return (
      <div
        className={`relative inline-flex items-center justify-center select-none ${className}`}
        style={{ width: w, height: h }}
      >
        {/* Interactive fine spray mist cloud when wear is logged */}
        {sprayBurstKey > 0 && (
          <span
            key={sprayBurstKey}
            className="flacon-mist-burst pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 z-10"
            style={{
              background: `radial-gradient(circle, ${palette.meniscus} 0%, ${palette.juiceTop}88 45%, transparent 74%)`,
            }}
          />
        )}

        <div
          className={`flacon-photo-frame relative flex h-full w-full items-center justify-center overflow-hidden ${
            size === "xs" ? "rounded-lg p-0.5" : "rounded-xl p-1"
          } ${isPlanned ? "opacity-80" : ""}`}
        >
          <img
            src={resolvedImage}
            alt={`${brand} ${name}`}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="flacon-photo-img h-full w-full object-contain"
          />
        </div>
      </div>
    );
  }

  // 2. GRACEFUL SCULPTED SVG FALLBACK (offline without cached photo or rare custom entry)
  const silhouette = getBottleSilhouette(brand, category, bottleMl);
  const capFinish = getCapFinish(brand, silhouette);
  const [capHi, capMid, capLo] = CAP_GRADIENTS[capFinish];
  const monogram = getHouseMonogram(brand);
  const concShort = concentration.toLowerCase().includes("extrait")
    ? "EXT"
    : concentration.toLowerCase().includes("toilette")
    ? "EDT"
    : concentration.toLowerCase().includes("cologne")
    ? "EDC"
    : "EDP";

  const fillRatio = isPlanned
    ? 0.78
    : Math.max(0.05, Math.min(1, remainingMl / Math.max(1, bottleMl)));

  const chamberTop = silhouette === "decant_vial" ? 42 : 46;
  const chamberBottom = 132;
  const liquidHeight = (chamberBottom - chamberTop) * fillRatio;
  const liquidY = chamberBottom - liquidHeight;

  const isLow =
    !isPlanned &&
    ((category === "decant" && remainingMl <= 3) ||
      remainingMl / Math.max(1, bottleMl) <= 0.2);

  const bottlePath = renderBottleClipPath(silhouette);
  const showLabel = size !== "xs";

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${className}`}
      style={{ width: w, height: h }}
      aria-hidden="true"
    >
      {sprayBurstKey > 0 && (
        <span
          key={sprayBurstKey}
          className="flacon-mist-burst pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2"
          style={{
            background: `radial-gradient(circle, ${palette.meniscus} 0%, ${palette.juiceTop}88 45%, transparent 74%)`,
          }}
        />
      )}

      <svg
        viewBox="0 0 100 154"
        width={w}
        height={h}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="overflow-visible drop-shadow-[0_8px_14px_rgba(20,16,10,0.12)]"
      >
        <defs>
          <clipPath id={`clip-${uid}`}>
            <path d={bottlePath} />
          </clipPath>
          <linearGradient id={`juice-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={palette.juiceTop} stopOpacity={isPlanned ? 0.36 : 0.88} />
            <stop offset="55%" stopColor={palette.juiceBottom} stopOpacity={isPlanned ? 0.3 : 0.82} />
            <stop offset="100%" stopColor={palette.juiceBottom} stopOpacity={isPlanned ? 0.42 : 0.94} />
          </linearGradient>
          <linearGradient id={`glass-${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.62" />
            <stop offset="16%" stopColor="#FFFFFF" stopOpacity="0.16" />
            <stop offset="52%" stopColor="#FFFFFF" stopOpacity="0.04" />
            <stop offset="86%" stopColor="#FFFFFF" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.52" />
          </linearGradient>
          <linearGradient id={`cap-${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={capHi} />
            <stop offset="45%" stopColor={capMid} />
            <stop offset="100%" stopColor={capLo} />
          </linearGradient>
          <linearGradient id={`collar-${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#F5ECD9" />
            <stop offset="50%" stopColor="#C7A66B" />
            <stop offset="100%" stopColor="#8A6C38" />
          </linearGradient>
        </defs>

        <ellipse
          cx="50"
          cy="146"
          rx={silhouette === "decant_vial" ? 19 : 31}
          ry="4.2"
          fill={palette.juiceBottom}
          fillOpacity={isPlanned ? 0.14 : 0.28}
        />

        {silhouette === "lv_cylinder" ? (
          <rect x="38" y="8" width="24" height="17" rx="3.5" fill={`url(#cap-${uid})`} />
        ) : silhouette === "decant_vial" ? (
          <rect x="39" y="10" width="22" height="17" rx="2.5" fill={`url(#cap-${uid})`} />
        ) : silhouette === "oval_medallion" ? (
          <rect x="40" y="8" width="20" height="18" rx="8" fill={`url(#cap-${uid})`} />
        ) : (
          <rect x="36" y="9" width="28" height="18" rx="2.5" fill={`url(#cap-${uid})`} />
        )}

        <line
          x1="41"
          y1="11.5"
          x2="59"
          y2="11.5"
          stroke="#FFFFFF"
          strokeOpacity="0.32"
          strokeWidth="1.2"
          strokeLinecap="round"
        />

        <rect x="42" y="26" width="16" height="6.5" rx="1.2" fill={`url(#collar-${uid})`} />
        <path d={bottlePath} fill="#FFFFFF" fillOpacity={isPlanned ? 0.14 : 0.26} />

        <g clipPath={`url(#clip-${uid})`}>
          <path
            d="M50 32 L50 116 Q50 128 57 134"
            stroke="#FFFFFF"
            strokeOpacity="0.52"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <g className="transition-all duration-500 ease-out">
            <rect
              x="14"
              y={liquidY}
              width="72"
              height={chamberBottom - liquidY + 14}
              fill={`url(#juice-${uid})`}
            />
            <ellipse
              cx="50"
              cy={liquidY}
              rx="32"
              ry="2.6"
              fill={palette.meniscus}
              fillOpacity={isPlanned ? 0.42 : 0.72}
            />
          </g>
          <path d="M16 131 Q50 127 84 131 L84 145 L16 145 Z" fill="#FFFFFF" fillOpacity="0.42" />
          <path
            d="M24 134 Q50 130.5 76 134"
            stroke="#FFFFFF"
            strokeOpacity="0.7"
            strokeWidth="1.2"
            fill="none"
          />
          <rect x="14" y="28" width="72" height="118" fill={`url(#glass-${uid})`} />
        </g>

        <path
          d={bottlePath}
          stroke={isLow ? "#C97B22" : "currentColor"}
          strokeOpacity={isPlanned ? 0.42 : isLow ? 0.75 : 0.28}
          strokeWidth={isPlanned ? "1.4" : "1.5"}
          strokeDasharray={isPlanned ? "3 2.5" : undefined}
        />

        {silhouette !== "decant_vial" ? (
          <path d="M26 52 L26 126" stroke="#FFFFFF" strokeOpacity="0.62" strokeWidth="2.1" strokeLinecap="round" />
        ) : (
          <path d="M39 40 L39 128" stroke="#FFFFFF" strokeOpacity="0.62" strokeWidth="1.8" strokeLinecap="round" />
        )}

        {showLabel && (
          <g>
            {silhouette === "oval_medallion" ? (
              <ellipse
                cx="50"
                cy="86"
                rx="18"
                ry="22"
                fill="#FAF7F1"
                fillOpacity={isPlanned ? 0.78 : 0.94}
                stroke="#25221E"
                strokeOpacity="0.22"
                strokeWidth="0.9"
              />
            ) : silhouette === "decant_vial" ? (
              <rect
                x="38"
                y="68"
                width="24"
                height="36"
                rx="1.5"
                fill="#FAF7F1"
                fillOpacity="0.92"
                stroke="#25221E"
                strokeOpacity="0.18"
                strokeWidth="0.8"
              />
            ) : (
              <rect
                x="30"
                y="64"
                width="40"
                height="44"
                rx="1.8"
                fill="#FAF7F1"
                fillOpacity={isPlanned ? 0.78 : 0.94}
                stroke="#25221E"
                strokeOpacity="0.18"
                strokeWidth="0.9"
              />
            )}
            <line
              x1={silhouette === "decant_vial" ? 42 : 36}
              y1={silhouette === "decant_vial" ? 75 : 73}
              x2={silhouette === "decant_vial" ? 58 : 64}
              y2={silhouette === "decant_vial" ? 75 : 73}
              stroke="#A67C46"
              strokeOpacity="0.55"
              strokeWidth="0.7"
            />
            <text
              x="50"
              y={silhouette === "decant_vial" ? 89 : 88}
              textAnchor="middle"
              fill="#1B1917"
              fontFamily="Cormorant Garamond, Georgia, serif"
              fontWeight="600"
              fontSize={silhouette === "decant_vial" ? "9.5" : "12.5"}
              letterSpacing="0.06em"
            >
              {monogram}
            </text>
            <text
              x="50"
              y={silhouette === "decant_vial" ? 99 : 100}
              textAnchor="middle"
              fill="#6B655C"
              fontFamily="Public Sans, system-ui, sans-serif"
              fontWeight="500"
              fontSize="6.4"
              letterSpacing="0.14em"
            >
              {isPlanned ? "WISH" : concShort}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
