import { describe, expect, it } from 'vitest';
import { createCatalog, hasAreaContent, hasContent } from './catalog';
import { areaFixture, areaNameFixture, muscleFixture, problemFixture, rhomboidFixture } from './fixtures';

describe('內容目錄', () => {
  it('依 ID 取得肌肉的中英文名稱', () => {
    const catalog = createCatalog({ muscles: [rhomboidFixture()] });

    const muscle = catalog.getMuscle('rhomboid');

    expect(muscle?.nameZh).toBe('菱形肌');
    expect(muscle?.nameEn).toBe('Rhomboid');
  });

  it('查無此 ID 時回傳 undefined', () => {
    const catalog = createCatalog({ muscles: [rhomboidFixture()] });

    expect(catalog.getMuscle('no-such-muscle')).toBeUndefined();
  });

  describe('搜尋', () => {
    const catalog = createCatalog({
      muscles: [
        muscleFixture({ id: 'trapezius', nameZh: '斜方肌', nameEn: 'Trapezius', aliases: ['僧帽肌'] }),
        muscleFixture({ id: 'hamstrings', nameZh: '膕旁肌', nameEn: 'Hamstrings', aliases: ['腿後肌群'] }),
        muscleFixture({ id: 'rhomboid', nameZh: '菱形肌', nameEn: 'Rhomboid' }),
      ],
    });
    const ids = (query: string) => catalog.search(query).map((m) => m.id);

    it('用中文名稱的一部分找到肌肉', () => {
      expect(ids('斜方')).toEqual(['trapezius']);
    });

    it('用英文名稱找到肌肉，不分大小寫', () => {
      expect(ids('HAMSTR')).toEqual(['hamstrings']);
    });

    it('用業界俗名找到肌肉', () => {
      expect(ids('僧帽肌')).toEqual(['trapezius']);
      expect(ids('腿後')).toEqual(['hamstrings']);
    });

    it('查無結果時回傳空清單', () => {
      expect(ids('不存在的肌肉')).toEqual([]);
    });

    it('前後空白會被忽略', () => {
      expect(ids('  菱形  ')).toEqual(['rhomboid']);
    });
  });

  describe('只有名稱的條目', () => {
    const catalog = createCatalog({
      muscles: [muscleFixture({ id: 'rhomboid', nameZh: '菱形肌', nameEn: 'Rhomboid', region: '背' })],
      nameOnly: [
        { id: 'serratus-anterior', nameZh: '前鋸肌', nameEn: 'Serratus anterior', region: '胸', layer: '淺層', meshes: ['Serratus anterior muscle'] },
      ],
    });

    it('可以依 ID 取得，並判斷為沒有內容', () => {
      const muscle = catalog.getMuscle('serratus-anterior');

      expect(muscle?.nameZh).toBe('前鋸肌');
      expect(hasContent(muscle!)).toBe(false);
    });

    it('有完整內容的肌肉判斷為有內容', () => {
      expect(hasContent(catalog.getMuscle('rhomboid')!)).toBe(true);
    });

    it('搜尋和分組都包含只有名稱的條目', () => {
      expect(catalog.search('serratus').map((m) => m.id)).toEqual(['serratus-anterior']);
      expect(catalog.groupByRegion().map((g) => [g.region, g.muscles.map((m) => m.id)])).toEqual([
        ['背', ['rhomboid']],
        ['胸', ['serratus-anterior']],
      ]);
    });
  });

  describe('解析 3D 網格名稱', () => {
    const catalog = createCatalog({
      muscles: [
        muscleFixture({ id: 'rhomboid', meshes: ['Rhomboid major muscle', 'Rhomboid minor muscle'] }),
      ],
      nameOnly: [
        {
          id: 'pectoralis-major',
          nameZh: '胸大肌',
          nameEn: 'Pectoralis major',
          region: '胸',
          layer: '淺層',
          meshes: ['(Abdominal part of pectoralis major muscle)', 'Clavicular head of pectoralis major muscle'],
        },
      ],
    });

    it('左右兩側與肌群的多塊網格都解析成同一個肌肉 ID', () => {
      expect(catalog.resolveMesh('M__Rhomboid_major_muscle__L')).toBe('rhomboid');
      expect(catalog.resolveMesh('M__Rhomboid_major_muscle__R')).toBe('rhomboid');
      expect(catalog.resolveMesh('M__Rhomboid_minor_muscle__L')).toBe('rhomboid');
    });

    it('名稱裡的括號與空白依 Blender 腳本的規則整理後比對', () => {
      expect(catalog.resolveMesh('M__Abdominal_part_of_pectoralis_major_muscle__R')).toBe('pectoralis-major');
      expect(catalog.resolveMesh('M__Clavicular_head_of_pectoralis_major_muscle__C')).toBe('pectoralis-major');
    });

    it('骨骼、不在目錄中的網格、格式不符的名稱都解析不到', () => {
      expect(catalog.resolveMesh('B__Scapula__L')).toBeUndefined();
      expect(catalog.resolveMesh('M__Supraspinatus_muscle__L')).toBeUndefined();
      expect(catalog.resolveMesh('Rhomboid_major_muscle')).toBeUndefined();
    });
  });

  it('依部位分組：分組照「頸、肩、背、腰臀、腿、胸、手臂」排序，組內照內容順序，沒有肌肉的部位不出現', () => {
    const catalog = createCatalog({
      muscles: [
        muscleFixture({ id: 'gastrocnemius', region: '腿' }),
        muscleFixture({ id: 'rhomboid', region: '背' }),
        muscleFixture({ id: 'scm', region: '頸' }),
        muscleFixture({ id: 'trapezius', region: '背' }),
      ],
    });

    const groups = catalog.groupByRegion().map((g) => [g.region, g.muscles.map((m) => m.id)]);

    expect(groups).toEqual([
      ['頸', ['scm']],
      ['背', ['rhomboid', 'trapezius']],
      ['腿', ['gastrocnemius']],
    ]);
  });

  describe('按摩部位', () => {
    const catalog = createCatalog({
      muscles: [],
      areas: [
        areaFixture({ id: 'forearm-back', nameZh: '前臂背側', skinRegions: ['Posterior region of forearm'] }),
        areaFixture({ id: 'wrist', nameZh: '手腕', skinRegions: ['Anterior region of wrist', 'Posterior region of wrist'] }),
      ],
    });

    it('依 ID 取得部位，查無此 ID 時回傳 undefined', () => {
      expect(catalog.getArea('forearm-back')?.nameZh).toBe('前臂背側');
      expect(catalog.getArea('no-such-area')).toBeUndefined();
    });

    it('左右兩側的皮膚網格解析成同一個部位 ID；一個部位可由多個皮膚分區組成', () => {
      expect(catalog.resolveAreaMesh('A__Posterior_region_of_forearm__L')).toBe('forearm-back');
      expect(catalog.resolveAreaMesh('A__Posterior_region_of_forearm__R')).toBe('forearm-back');
      expect(catalog.resolveAreaMesh('A__Anterior_region_of_wrist__L')).toBe('wrist');
      expect(catalog.resolveAreaMesh('A__Posterior_region_of_wrist__R')).toBe('wrist');
    });

    it('不屬於任何部位的皮膚、頭部皮膚、肌肉網格都解析不到部位', () => {
      expect(catalog.resolveAreaMesh('A__Umbilical_region__C')).toBeUndefined();
      expect(catalog.resolveAreaMesh('S__Frontal_region__L')).toBeUndefined();
      expect(catalog.resolveAreaMesh('M__Posterior_region_of_forearm__L')).toBeUndefined();
    });

    it('依部位分類分組：照「頸肩、背、腰臀、手臂、腿、胸」排序，組內照內容順序，沒有部位的分類不出現', () => {
      const grouped = createCatalog({
        muscles: [],
        areas: [
          areaFixture({ id: 'calf', category: '腿' }),
          areaFixture({ id: 'forearm-back', category: '手臂' }),
          areaFixture({ id: 'nape', category: '頸肩' }),
          areaFixture({ id: 'wrist', category: '手臂' }),
        ],
      });

      const groups = grouped.groupAreasByCategory().map((g) => [g.category, g.areas.map((a) => a.id)]);

      expect(groups).toEqual([
        ['頸肩', ['nape']],
        ['手臂', ['forearm-back', 'wrist']],
        ['腿', ['calf']],
      ]);
    });

    it('用中文名稱的一部分或俗名搜尋部位', () => {
      const searchable = createCatalog({
        muscles: [muscleFixture({ id: 'trapezius', nameZh: '斜方肌', nameEn: 'Trapezius' })],
        areas: [
          areaFixture({ id: 'forearm-back', nameZh: '前臂背側', aliases: ['小手臂'] }),
          areaFixture({ id: 'wrist', nameZh: '手腕', aliases: [] }),
        ],
      });
      const ids = (query: string) => searchable.searchAreas(query).map((a) => a.id);

      expect(ids('前臂')).toEqual(['forearm-back']);
      expect(ids('小手臂')).toEqual(['forearm-back']);
      expect(ids('斜方')).toEqual([]);
    });

    it('只有名稱的部位照內容順序和完整部位排在一起，可取得、搜尋、解析網格，判斷為沒有內容', () => {
      const mixed = createCatalog({
        muscles: [],
        areas: [
          areaNameFixture({ id: 'elbow', nameZh: '手肘', aliases: ['肘窩'], skinRegions: ['Cubital fossa'] }),
          areaFixture({ id: 'forearm-back' }),
          areaNameFixture({ id: 'wrist', nameZh: '手腕', skinRegions: ['Posterior region of wrist'] }),
        ],
      });

      expect(mixed.groupAreasByCategory()).toEqual([
        { category: '手臂', areas: [mixed.getArea('elbow'), mixed.getArea('forearm-back'), mixed.getArea('wrist')] },
      ]);
      expect(mixed.searchAreas('肘窩').map((a) => a.id)).toEqual(['elbow']);
      expect(mixed.resolveAreaMesh('A__Cubital_fossa__L')).toBe('elbow');
      expect(hasAreaContent(mixed.getArea('elbow')!)).toBe(false);
      expect(hasAreaContent(mixed.getArea('forearm-back')!)).toBe(true);
    });
  });

  describe('常見問題', () => {
    const catalog = createCatalog({
      muscles: [],
      problems: [problemFixture({ id: 'mouse-typing' }), problemFixture({ id: 'sitting', title: '長時間久坐' })],
    });

    it('依 ID 取得常見問題，查無此 ID 時回傳 undefined', () => {
      expect(catalog.getProblem('sitting')?.title).toBe('長時間久坐');
      expect(catalog.getProblem('no-such-problem')).toBeUndefined();
    });

    it('照內容順序列出所有常見問題；沒有內容時是空清單', () => {
      expect(catalog.listProblems().map((p) => p.id)).toEqual(['mouse-typing', 'sitting']);
      expect(createCatalog({ muscles: [] }).listProblems()).toEqual([]);
    });
  });
});
