import type { OccasionId, OutfitPalette } from "../types";

export interface OccasionMeta {
  id: OccasionId;
  label: string;
  shortLabel: string;
  description: string;
  etiquetteBanner?: {
    level: "warning" | "info";
    title: string;
    detail: string;
  };
}

export const OCCASIONS: OccasionMeta[] = [
  {
    id: "campus",
    label: "返學 / 圖書館",
    shortLabel: "返學・溫書",
    description: "室內冷氣＋近距離坐隔離座，追求清爽耐聞唔打擾人。",
  },
  {
    id: "ward",
    label: "醫院實習 / 病房",
    shortLabel: "醫院實習",
    description: "遵循臨床感染控制及病人過敏守則。",
    etiquetteBanner: {
      level: "warning",
      title: "病人接觸時段（Patient-Facing Ward）：建議免噴",
      detail:
        "避免刺激哮喘、化療噁心或過敏病人。下方清單只顯示「非病人簡報／收工搭車」最安全嘅 4 支極致貼膚香（上限 1–2 噴鎖骨衫內）。",
    },
  },
  {
    id: "gym_pre",
    label: "24/7 Gym 操前",
    shortLabel: "Gym 操前",
    description: "只選清透薄荷／柑橘／皂感，流汗唔會變膩或攻鼻。",
    etiquetteBanner: {
      level: "info",
      title: "已啟用健身房禮儀過濾",
      detail: "自動排除所有甜香、烏木、煙燻與重濃香（上限 2 噴於胸口衫內）。",
    },
  },
  {
    id: "gym_post",
    label: "Gym 後沖涼出街",
    shortLabel: "Gym 後出街",
    description: "沖完涼配 Hoodie / Athleisure，展現乾淨陽光運動氣場。",
  },
  {
    id: "interview",
    label: "HA 見工 / Presentation",
    shortLabel: "見工・匯報",
    description: "乾淨企理、斯文可靠、零侵略性（上限 1–2 噴）。",
  },
  {
    id: "cafe_date",
    label: "日間 Café 約會",
    shortLabel: "日間約會",
    description: "近距離互動，親和又有辨識度嘅茶香、花果或木質調。",
  },
  {
    id: "summer_casual",
    label: "酷暑出街 / 渡假",
    shortLabel: "酷暑休閒",
    description: "應對香港 28–34°C 高溫高濕，爽脆降溫唔黏膩。",
  },
  {
    id: "evening_date",
    label: "晚飯 / Bar 約會",
    shortLabel: "夜晚約會",
    description: "微涼至寒冬夜間，放大層次感、煙燻茶或暖甜辛香。",
  },
  {
    id: "grad_din",
    label: "Grad Din / 正式晚宴",
    shortLabel: "Grad Din",
    description: "西裝晚禮服壓場高階香（重香限 1–2 噴，切忌貪多）。",
  },
  {
    id: "party",
    label: "Party / 唱 K",
    shortLabel: "夜聚・唱 K",
    description: "活潑搶眼、留香擴散力強，頂得住嘈雜環境。",
  },
  {
    id: "sleep",
    label: "放工減壓 / 侍寢",
    shortLabel: "減壓・睡前",
    description: "冷氣房貼膚放鬆，幫助落完 Ward 徹底切換心情。",
  },
];

export interface OutfitPaletteMeta {
  id: OutfitPalette;
  label: string;
  sublabel: string;
  swatches: [string, string, string];
}

export const OUTFIT_PALETTES: OutfitPaletteMeta[] = [
  {
    id: "athletic_clean",
    label: "白・灰・藏青",
    sublabel: "重磅白 Tee / 運動 / 白恤衫",
    swatches: ["#F3F2EE", "#A5ABB3", "#1F334D"],
  },
  {
    id: "workwear_earth",
    label: "軍綠・卡其・丹寧",
    sublabel: "工裝直褲 / Dickies / 牛仔",
    swatches: ["#556146", "#BFA988", "#3B5570"],
  },
  {
    id: "ivy_knit",
    label: "米白・駝色・針織",
    sublabel: "冷衫 / 燈芯絨 / Loafers",
    swatches: ["#EAE1D0", "#A67C52", "#4E3829"],
  },
  {
    id: "evening_black",
    label: "全黑・皮褸・西裝",
    sublabel: "大褸 / Blouson / 晚裝",
    swatches: ["#1C1B1A", "#3D3A37", "#6B2D36"],
  },
];

export const WEATHER_PRESETS = [
  { label: "嚴寒乾燥", tempC: 12, humidity: 48 },
  { label: "微涼春秋", tempC: 21, humidity: 65 },
  { label: "強冷氣室內", tempC: 22, humidity: 55 },
  { label: "濕熱夏天", tempC: 31, humidity: 84 },
];

export function getOccasions(isPublic = false): OccasionMeta[] {
  if (!isPublic) return OCCASIONS;
  return OCCASIONS.map((o) => {
    if (o.id === "ward") {
      return {
        ...o,
        label: "無香 / 敏感密閉空間",
        shortLabel: "無香・敏感",
        description: "醫院、診所或對氣味敏感嘅密閉場所，建議免噴或極致貼膚。",
        etiquetteBanner: {
          level: "warning",
          title: "敏感／密閉無香場所：建議免噴或極輕貼膚",
          detail:
            "避免刺激哮喘或過敏人士。下方只顯示櫃內最輕柔貼膚嘅淡香（上限 1–2 噴鎖骨衫內）。",
        },
      };
    }
    if (o.id === "gym_pre") {
      return { ...o, label: "運動 / Gym 前", shortLabel: "運動前" };
    }
    if (o.id === "gym_post") {
      return { ...o, label: "運動後沖涼出街", shortLabel: "運動後" };
    }
    if (o.id === "interview") {
      return { ...o, label: "見工 / Presentation", shortLabel: "見工・匯報" };
    }
    if (o.id === "grad_din") {
      return { ...o, label: "正式晚宴 / 飲宴", shortLabel: "晚宴・飲宴" };
    }
    if (o.id === "sleep") {
      return {
        ...o,
        description: "冷氣房貼膚放鬆，幫助放工放學徹底切換心情。",
      };
    }
    return o;
  });
}
