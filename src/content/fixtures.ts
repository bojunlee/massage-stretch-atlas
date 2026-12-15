import type { Area, AreaName, Muscle, Problem } from './types';

export function rhomboidFixture(): Muscle {
  return {
    id: 'rhomboid',
    nameZh: '菱形肌',
    nameEn: 'Rhomboid',
    region: '背',
    layer: '深層',
    aliases: ['菱狀肌'],
    meshes: ['Rhomboid major muscle', 'Rhomboid minor muscle'],
    origin: '起點',
    insertion: '止點',
    action: '功能',
    techniques: [
      {
        type: '揉',
        video: 'videos/placeholder.mp4',
        clientPosition: '俯臥',
        steps: ['步驟一'],
        pressureAndDuration: '中等力道，1–2 分鐘',
        contraindications: ['禁忌一'],
      },
    ],
    stretches: [
      {
        name: '抱胸前伸',
        video: 'videos/placeholder.mp4',
        steps: ['步驟一'],
        holdSeconds: 30,
        reps: 3,
        sets: 1,
        cautions: ['注意一'],
      },
    ],
    reviewed: false,
  };
}

export function muscleFixture(overrides: Partial<Muscle> & Pick<Muscle, 'id'>): Muscle {
  return { ...rhomboidFixture(), aliases: [], ...overrides };
}

export function areaFixture(overrides: Partial<Area> & Pick<Area, 'id'>): Area {
  const muscle = rhomboidFixture();
  return {
    nameZh: '前臂背側',
    aliases: [],
    category: '手臂',
    skinRegions: ['Posterior region of forearm'],
    summary: '簡介',
    techniques: muscle.techniques,
    stretches: muscle.stretches,
    anatomy: ['基礎解剖'],
    relatedMuscleIds: ['rhomboid'],
    reviewed: false,
    ...overrides,
  };
}

/** 常見問題：預設引用 areaFixture 的前臂背側與它的拉伸「抱胸前伸」 */
export function problemFixture(overrides: Partial<Problem> & Pick<Problem, 'id'>): Problem {
  return {
    title: '長時間握滑鼠／打字',
    symptoms: ['症狀一'],
    steps: [{ areaId: 'forearm-back', instruction: '做法', duration: '1 分鐘' }],
    homeStretches: [{ areaId: 'forearm-back', stretchName: '抱胸前伸' }],
    cautions: ['注意一'],
    reviewed: false,
    ...overrides,
  };
}

/** 只有名稱、還沒有教學內容的部位 */
export function areaNameFixture(overrides: Partial<AreaName> & Pick<AreaName, 'id'>): AreaName {
  return {
    nameZh: '手腕',
    aliases: [],
    category: '手臂',
    skinRegions: ['Posterior region of wrist'],
    ...overrides,
  };
}
