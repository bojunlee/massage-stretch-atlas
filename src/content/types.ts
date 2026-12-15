export type TechniqueType = '推' | '揉' | '按' | '拿' | '摩' | '點' | '拍';

export type ClientPosition = '俯臥' | '仰臥' | '側臥' | '坐姿';

/** 研究實證的依據，由強到弱：中等、低、很低是直接研究（照系統性回顧，多為 GRADE 的評定）；間接證據是從相同機轉的研究推論；臨床共識來自臨床指引或專業教材；缺乏依據表示以上都找不到 */
export const EVIDENCE_LEVELS = ['中等', '低', '很低', '間接證據', '臨床共識', '缺乏依據'] as const;

export type EvidenceLevel = (typeof EVIDENCE_LEVELS)[number];

/** 文獻來源：label 是小字顯示的「作者 年份，期刊或類型」，url 連到 DOI、PubMed 或官方頁面 */
export interface EvidenceSource {
  label: string;
  url: string;
}

/** 研究實證：研究發現了什麼、證據等級與來源 */
export interface Evidence {
  level: EvidenceLevel;
  summary: string;
  /** 除了「缺乏依據」，至少要有一個來源 */
  sources: EvidenceSource[];
}

export interface Technique {
  type: TechniqueType;
  /** 同一部位有兩個相同手法時用來區分，例如「放鬆」「激痛點」；標題顯示成「按（激痛點）」 */
  variant?: string;
  video: string;
  /** 示範動畫檔路徑（選填，預留給未來；格式與畫面呈現尚未決定，畫面目前不顯示） */
  animation?: string;
  clientPosition: ClientPosition;
  steps: string[];
  pressureAndDuration: string;
  contraindications: string[];
  evidence?: Evidence;
}

export interface Stretch {
  name: string;
  video: string;
  steps: string[];
  holdSeconds: number;
  reps: number;
  sets: number;
  cautions: string[];
  evidence?: Evidence;
}

export const REGIONS = ['頸', '肩', '背', '腰臀', '腿', '胸', '手臂'] as const;

export type Region = (typeof REGIONS)[number];

export const LAYERS = ['淺層', '深層'] as const;

export type Layer = (typeof LAYERS)[number];

export interface MuscleName {
  id: string;
  nameZh: string;
  nameEn: string;
  region: Region;
  layer: Layer;
  aliases?: string[];
  /** Z-Anatomy 的英文物件名稱（不含 .l／.r 後綴），一塊肌肉可對應多個 */
  meshes: string[];
}

export interface Muscle extends MuscleName {
  origin: string;
  insertion: string;
  action: string;
  techniques: Technique[];
  stretches: Stretch[];
  reviewed: boolean;
}

export type CatalogMuscle = Muscle | MuscleName;

export const AREA_CATEGORIES = ['頸肩', '背', '腰臀', '手臂', '腿', '胸'] as const;

export type AreaCategory = (typeof AREA_CATEGORIES)[number];

/** 按摩部位：給按摩人員用的身體區塊，左右算同一個部位。只有名稱、還沒有教學內容時點選顯示「內容建置中」 */
export interface AreaName {
  id: string;
  nameZh: string;
  aliases: string[];
  category: AreaCategory;
  /** Z-Anatomy「Regions of human body」的皮膚分區名稱（不含 .l／.r） */
  skinRegions: string[];
}

/** 有完整教學內容的按摩部位 */
export interface Area extends AreaName {
  summary: string;
  techniques: Technique[];
  stretches: Stretch[];
  /** 基礎解剖：主要肌肉、位置與淺深層關係、骨性標記，一個元素一段 */
  anatomy: string[];
  relatedMuscleIds: string[];
  reviewed: boolean;
}

export type CatalogArea = Area | AreaName;

/** 常見問題的一個按摩步驟：連到部位，加上一句做法與建議時間 */
export interface ProblemStep {
  areaId: string;
  instruction: string;
  duration: string;
}

/** 建議回家做的拉伸：引用某個部位拉伸清單中的拉伸名稱 */
export interface HomeStretch {
  areaId: string;
  stretchName: string;
}

/** 常見問題：一個常見情境（例如長時間握滑鼠），有順序的按摩步驟與回家拉伸 */
export interface Problem {
  id: string;
  title: string;
  symptoms: string[];
  steps: ProblemStep[];
  homeStretches: HomeStretch[];
  cautions: string[];
  /** 研究怎麼說：這個情境整體的研究發現（例如久坐時起身活動比按摩更有效） */
  evidence?: Evidence;
  reviewed: boolean;
}

export interface ContentData {
  muscles: Muscle[];
  nameOnly?: MuscleName[];
  /** 刻意不收錄、在 3D 上不可點選的肌肉網格（Z-Anatomy 名稱，不含 .l／.r） */
  excludedMeshes?: string[];
  /** 依身體順序排列；完整部位與只有名稱的部位混在同一個陣列 */
  areas?: CatalogArea[];
  /** 不屬於任何部位、在 3D 上不可點選的身體皮膚分區（Z-Anatomy 名稱，不含 .l／.r） */
  excludedSkinRegions?: string[];
  problems?: Problem[];
}
