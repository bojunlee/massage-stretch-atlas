import { sanitizeMeshName } from './catalog';
import { AREA_CATEGORIES, EVIDENCE_LEVELS, LAYERS, REGIONS } from './types';

const NAME_FIELDS = ['id', 'nameZh', 'nameEn', 'region', 'layer', 'meshes'];
const DETAIL_FIELDS = ['origin', 'insertion', 'action', 'techniques', 'stretches', 'reviewed'];
const AREA_NAME_FIELDS = ['id', 'nameZh', 'aliases', 'category', 'skinRegions'];
const AREA_DETAIL_FIELDS = ['summary', 'techniques', 'stretches', 'anatomy', 'relatedMuscleIds', 'reviewed'];
/** 完整部位中不可為空陣列的欄位 */
const AREA_NON_EMPTY_FIELDS = ['anatomy', 'relatedMuscleIds'];
const PROBLEM_FIELDS = ['id', 'title', 'symptoms', 'steps', 'homeStretches', 'cautions', 'reviewed'];
const PROBLEM_NON_EMPTY_FIELDS = ['symptoms', 'steps', 'homeStretches', 'cautions'];
const PROBLEM_STEP_FIELDS = ['areaId', 'instruction', 'duration'];
const HOME_STRETCH_FIELDS = ['areaId', 'stretchName'];
const TECHNIQUE_FIELDS =['type', 'video', 'clientPosition', 'steps', 'pressureAndDuration', 'contraindications'];
const STRETCH_FIELDS = ['name', 'video', 'steps', 'holdSeconds', 'reps', 'sets', 'cautions'];

type Entry = Record<string, unknown>;
type VideoExists = (path: string) => boolean;

function missingFields(entry: Entry, fields: string[]): string[] {
  return fields.filter((f) => entry[f] === undefined || entry[f] === '');
}

function asEntries(value: unknown): Entry[] {
  return Array.isArray(value) ? (value as Entry[]) : [];
}

function asStrings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
}

/** 研究實證（選填）：等級在清單內、有說明、除了「缺乏依據」都要有來源，來源要有標示與 https 網址 */
function validateEvidence(evidence: unknown, label: string): string[] {
  if (evidence === undefined) return [];
  const entry = evidence as Entry;
  const errors: string[] = [];
  if (!EVIDENCE_LEVELS.includes(entry.level as never)) errors.push(`${label}研究實證等級不在清單內 ${String(entry.level)}`);
  if (typeof entry.summary !== 'string' || entry.summary.trim() === '') errors.push(`${label}研究實證缺少說明`);
  const sources = asEntries(entry.sources);
  if (entry.level !== '缺乏依據' && sources.length === 0) errors.push(`${label}研究實證缺少來源`);
  sources.forEach((source, i) => {
    const sourceLabel = `${label}研究實證來源 #${i + 1}`;
    if (typeof source.label !== 'string' || source.label.trim() === '') errors.push(`${sourceLabel} 缺少標示`);
    if (typeof source.url !== 'string' || !source.url.startsWith('https://')) {
      errors.push(`${sourceLabel} 網址必須是 https 開頭 ${String(source.url)}`);
    }
  });
  return errors;
}

function validateItems(items: Entry[], label: string, fields: string[], videoExists: VideoExists): string[] {
  return items.flatMap((item, i) => {
    const itemLabel = `${label} #${i + 1}`;
    const errors = missingFields(item, fields).map((field) => `${itemLabel} 缺少欄位 ${field}`);
    if (typeof item.video === 'string' && !videoExists(item.video)) {
      errors.push(`${itemLabel} 影片不存在 ${item.video}`);
    }
    if (typeof item.animation === 'string' && !videoExists(item.animation)) {
      errors.push(`${itemLabel} 動畫不存在 ${item.animation}`);
    }
    errors.push(...validateEvidence(item.evidence, `${itemLabel} `));
    return errors;
  });
}

function duplicateTechniques(items: Entry[], label: string): string[] {
  const seen = new Set<string>();
  return items.flatMap((item, i) => {
    const key = `${String(item.type)}|${String(item.variant ?? '')}`;
    const duplicate = seen.has(key);
    seen.add(key);
    return duplicate ? [`${label} #${i + 1} 和前面的手法重複 ${String(item.type)}，要用 variant 區分`] : [];
  });
}

function validateEnum(muscle: Entry, field: string, allowed: readonly string[], label: string, name: string): string[] {
  const value = muscle[field];
  if (value === undefined || allowed.includes(value as string)) return [];
  return [`${label}: ${name}不在清單內 ${String(value)}`];
}

function validateName(muscle: Entry, label: string): string[] {
  const noMeshes = Array.isArray(muscle.meshes) && muscle.meshes.length === 0;
  return [
    ...missingFields(muscle, NAME_FIELDS).map((field) => `${label}: 缺少欄位 ${field}`),
    ...(noMeshes ? [`${label}: 缺少欄位 meshes`] : []),
    ...validateEnum(muscle, 'region', REGIONS, label, '部位'),
    ...validateEnum(muscle, 'layer', LAYERS, label, '分層'),
  ];
}

function validateDetail(muscle: Entry, label: string, videoExists: VideoExists): string[] {
  return [
    ...missingFields(muscle, DETAIL_FIELDS).map((field) => `${label}: 缺少欄位 ${field}`),
    ...validateItems(asEntries(muscle.techniques), `${label}: 手法`, TECHNIQUE_FIELDS, videoExists),
    ...validateItems(asEntries(muscle.stretches), `${label}: 拉伸`, STRETCH_FIELDS, videoExists),
  ];
}

function validateArea(area: Entry, label: string, videoExists: VideoExists): string[] {
  const noRegions = Array.isArray(area.skinRegions) && area.skinRegions.length === 0;
  // 只要填了任何一個教學欄位就視為完整部位，避免漏填的欄位被當成「只有名稱」而沒檢查到
  const detailed = AREA_DETAIL_FIELDS.some((field) => area[field] !== undefined);
  const fields = detailed ? [...AREA_NAME_FIELDS, ...AREA_DETAIL_FIELDS] : AREA_NAME_FIELDS;
  const emptyFields = detailed
    ? AREA_NON_EMPTY_FIELDS.filter((field) => Array.isArray(area[field]) && (area[field] as unknown[]).length === 0)
    : [];
  return [
    ...missingFields(area, fields).map((field) => `${label}: 缺少欄位 ${field}`),
    ...emptyFields.map((field) => `${label}: 缺少欄位 ${field}`),
    ...(noRegions ? [`${label}: 缺少欄位 skinRegions`] : []),
    ...validateEnum(area, 'category', AREA_CATEGORIES, label, '部位分類'),
    ...validateItems(asEntries(area.techniques), `${label}: 手法`, TECHNIQUE_FIELDS, videoExists),
    ...duplicateTechniques(asEntries(area.techniques), `${label}: 手法`),
    ...validateItems(asEntries(area.stretches), `${label}: 拉伸`, STRETCH_FIELDS, videoExists),
  ];
}

function validateProblem(problem: Entry, label: string, areasById: Map<unknown, Entry>): string[] {
  const empty = PROBLEM_NON_EMPTY_FIELDS.filter(
    (field) => Array.isArray(problem[field]) && (problem[field] as unknown[]).length === 0,
  );
  const errors = [
    ...missingFields(problem, PROBLEM_FIELDS).map((field) => `${label}: 缺少欄位 ${field}`),
    ...empty.map((field) => `${label}: 缺少欄位 ${field}`),
    ...validateEvidence(problem.evidence, `${label}: `),
  ];

  asEntries(problem.steps).forEach((step, i) => {
    const stepLabel = `${label}: 步驟 #${i + 1}`;
    errors.push(...missingFields(step, PROBLEM_STEP_FIELDS).map((field) => `${stepLabel} 缺少欄位 ${field}`));
    if (step.areaId !== undefined && !areasById.has(step.areaId)) errors.push(`${stepLabel} 部位不存在 ${String(step.areaId)}`);
  });

  asEntries(problem.homeStretches).forEach((home, i) => {
    const homeLabel = `${label}: 回家拉伸 #${i + 1}`;
    errors.push(...missingFields(home, HOME_STRETCH_FIELDS).map((field) => `${homeLabel} 缺少欄位 ${field}`));
    const area = areasById.get(home.areaId);
    if (home.areaId === undefined) return;
    if (!area) {
      errors.push(`${homeLabel} 部位不存在 ${String(home.areaId)}`);
      return;
    }
    const stretchNames = asEntries(area.stretches).map((s) => s.name);
    if (!stretchNames.includes(home.stretchName)) {
      errors.push(`${homeLabel} 拉伸不在 部位 ${String(home.areaId)} 的拉伸清單中 ${String(home.stretchName)}`);
    }
  });
  return errors;
}

export function validateContent(
  data: {
    muscles: object[];
    nameOnly?: object[];
    excludedMeshes?: string[];
    areas?: object[];
    excludedSkinRegions?: string[];
    problems?: object[];
  },
  videoExists: VideoExists,
): string[] {
  const errors: string[] = [];
  const seenIds = new Set<unknown>();
  const meshOwners = new Map<string, string>();

  const entries = [
    ...(data.muscles as Entry[]).map((muscle) => ({ muscle, detailed: true })),
    ...((data.nameOnly ?? []) as Entry[]).map((muscle) => ({ muscle, detailed: false })),
  ];

  for (const { muscle, detailed } of entries) {
    const label = String(muscle.id ?? '(無 ID)');

    if (seenIds.has(muscle.id)) errors.push(`${label}: ID 重複`);
    seenIds.add(muscle.id);

    errors.push(...validateName(muscle, label));
    if (detailed) errors.push(...validateDetail(muscle, label, videoExists));

    for (const mesh of asStrings(muscle.meshes)) {
      const owner = meshOwners.get(sanitizeMeshName(mesh));
      if (owner !== undefined) errors.push(`${label}: 網格已被 ${owner} 使用 ${mesh}`);
      else meshOwners.set(sanitizeMeshName(mesh), label);
    }
  }

  for (const mesh of data.excludedMeshes ?? []) {
    const owner = meshOwners.get(sanitizeMeshName(mesh));
    if (owner !== undefined) errors.push(`排除清單: 網格已被 ${owner} 使用 ${mesh}`);
  }

  const seenAreaIds = new Set<unknown>();
  const regionOwners = new Map<string, string>();
  for (const area of (data.areas ?? []) as Entry[]) {
    const label = `部位 ${String(area.id ?? '(無 ID)')}`;
    if (seenAreaIds.has(area.id)) errors.push(`${label}: ID 重複`);
    seenAreaIds.add(area.id);

    errors.push(...validateArea(area, label, videoExists));

    for (const muscleId of asStrings(area.relatedMuscleIds)) {
      if (!seenIds.has(muscleId)) errors.push(`${label}: 相關肌肉不存在 ${muscleId}`);
    }
    for (const region of asStrings(area.skinRegions)) {
      const owner = regionOwners.get(sanitizeMeshName(region));
      if (owner !== undefined) errors.push(`${label}: 皮膚分區已被 ${owner} 使用 ${region}`);
      else regionOwners.set(sanitizeMeshName(region), label);
    }
  }

  for (const region of data.excludedSkinRegions ?? []) {
    const owner = regionOwners.get(sanitizeMeshName(region));
    if (owner !== undefined) errors.push(`不可點選清單: 皮膚分區已被 ${owner} 使用 ${region}`);
  }

  const areasById = new Map(((data.areas ?? []) as Entry[]).map((area) => [area.id, area]));
  const seenProblemIds = new Set<unknown>();
  for (const problem of (data.problems ?? []) as Entry[]) {
    const label = `常見問題 ${String(problem.id ?? '(無 ID)')}`;
    if (seenProblemIds.has(problem.id)) errors.push(`${label}: ID 重複`);
    seenProblemIds.add(problem.id);
    errors.push(...validateProblem(problem, label, areasById));
  }
  return errors;
}
