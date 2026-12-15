import {
  AREA_CATEGORIES,
  REGIONS,
  type Area,
  type AreaCategory,
  type CatalogArea,
  type CatalogMuscle,
  type ContentData,
  type Muscle,
  type Problem,
  type Region,
} from './types';

export interface RegionGroup {
  region: Region;
  muscles: CatalogMuscle[];
}

export interface AreaGroup {
  category: AreaCategory;
  areas: CatalogArea[];
}

export interface Catalog {
  getMuscle(id: string): CatalogMuscle | undefined;
  search(query: string): CatalogMuscle[];
  groupByRegion(): RegionGroup[];
  /** 把 3D 網格名稱（`M__<名稱>__<L|R|C>`）解析成肌肉 ID */
  resolveMesh(meshName: string): string | undefined;
  getArea(id: string): CatalogArea | undefined;
  /** 把身體皮膚網格名稱（`A__<名稱>__<L|R|C>`）解析成部位 ID */
  resolveAreaMesh(meshName: string): string | undefined;
  searchAreas(query: string): CatalogArea[];
  groupAreasByCategory(): AreaGroup[];
  getProblem(id: string): Problem | undefined;
  /** 照內容順序列出所有常見問題 */
  listProblems(): Problem[];
}

const MUSCLE_MESH_NAME = /^M__(.+)__[LRC]$/;
const AREA_MESH_NAME = /^A__(.+)__[LRC]$/;

/** 必須與 scripts/build-model.py 的 sanitize() 相同 */
export function sanitizeMeshName(name: string): string {
  return name
    .replace(/[^A-Za-z0-9]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
}

export function hasContent(muscle: CatalogMuscle): muscle is Muscle {
  return 'techniques' in muscle;
}

export function hasAreaContent(area: CatalogArea): area is Area {
  return 'techniques' in area;
}

function searchableNames(muscle: CatalogMuscle): string[] {
  return [muscle.nameZh, muscle.nameEn, ...(muscle.aliases ?? [])].map((name) => name.toLowerCase());
}

export function createCatalog(data: ContentData): Catalog {
  const all: CatalogMuscle[] = [...data.muscles, ...(data.nameOnly ?? [])];
  const byId = new Map(all.map((m) => [m.id, m]));
  const idByMesh = new Map(all.flatMap((m) => m.meshes.map((mesh) => [sanitizeMeshName(mesh), m.id])));
  const areas = data.areas ?? [];
  const areaById = new Map(areas.map((a) => [a.id, a]));
  const areaIdByRegion = new Map(areas.flatMap((a) => a.skinRegions.map((r) => [sanitizeMeshName(r), a.id])));
  const problems = data.problems ?? [];
  return {
    getProblem: (id) => problems.find((p) => p.id === id),
    listProblems: () => problems,
    getArea: (id) => areaById.get(id),
    searchAreas: (query) => {
      const keyword = query.trim().toLowerCase();
      return areas.filter((a) => [a.nameZh, ...a.aliases].some((name) => name.toLowerCase().includes(keyword)));
    },
    groupAreasByCategory: () =>
      AREA_CATEGORIES.map((category) => ({ category, areas: areas.filter((a) => a.category === category) })).filter(
        (group) => group.areas.length > 0,
      ),
    resolveAreaMesh: (meshName) => {
      const match = AREA_MESH_NAME.exec(meshName);
      return match ? areaIdByRegion.get(match[1]) : undefined;
    },
    resolveMesh: (meshName) => {
      const match = MUSCLE_MESH_NAME.exec(meshName);
      return match ? idByMesh.get(match[1]) : undefined;
    },
    getMuscle: (id) => byId.get(id),
    search: (query) => {
      const keyword = query.trim().toLowerCase();
      return all.filter((m) => searchableNames(m).some((name) => name.includes(keyword)));
    },
    groupByRegion: () =>
      REGIONS.map((region) => ({ region, muscles: all.filter((m) => m.region === region) })).filter(
        (group) => group.muscles.length > 0,
      ),
  };
}
