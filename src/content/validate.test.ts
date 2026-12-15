import { describe, expect, it } from 'vitest';
import { validateContent } from './validate';
import { areaFixture, areaNameFixture, problemFixture, rhomboidFixture } from './fixtures';

const allVideosExist = () => true;

describe('內容格式驗證', () => {
  it('完整的內容沒有錯誤', () => {
    expect(validateContent({ muscles: [rhomboidFixture()] }, allVideosExist)).toEqual([]);
  });

  it('缺少必填欄位時回報是哪塊肌肉的哪個欄位', () => {
    const { origin: _omitted, ...withoutOrigin } = rhomboidFixture();

    const errors = validateContent({ muscles: [withoutOrigin] }, allVideosExist);

    expect(errors).toEqual(['rhomboid: 缺少欄位 origin']);
  });

  it('手法缺少必填欄位時回報是第幾個手法', () => {
    const muscle = rhomboidFixture();
    const { steps: _omitted, ...withoutSteps } = muscle.techniques[0];

    const errors = validateContent({ muscles: [{ ...muscle, techniques: [withoutSteps] }] }, allVideosExist);

    expect(errors).toEqual(['rhomboid: 手法 #1 缺少欄位 steps']);
  });

  it('拉伸缺少必填欄位時回報是第幾個拉伸', () => {
    const muscle = rhomboidFixture();
    const { holdSeconds: _omitted, ...withoutHold } = muscle.stretches[0];

    const errors = validateContent({ muscles: [{ ...muscle, stretches: [withoutHold] }] }, allVideosExist);

    expect(errors).toEqual(['rhomboid: 拉伸 #1 缺少欄位 holdSeconds']);
  });

  it('拉伸影片不存在時回報路徑', () => {
    const muscle = rhomboidFixture();
    const stretch = { ...muscle.stretches[0], video: 'videos/missing.mp4' };

    const errors = validateContent(
      { muscles: [{ ...muscle, stretches: [stretch] }] },
      (path) => path !== 'videos/missing.mp4',
    );

    expect(errors).toEqual(['rhomboid: 拉伸 #1 影片不存在 videos/missing.mp4']);
  });

  it('手法可以選填示範動畫', () => {
    const muscle = rhomboidFixture();
    const technique = { ...muscle.techniques[0], animation: 'animations/rhomboid-knead.glb' };

    expect(validateContent({ muscles: [{ ...muscle, techniques: [technique] }] }, allVideosExist)).toEqual([]);
  });

  it('手法動畫檔不存在時回報路徑', () => {
    const muscle = rhomboidFixture();
    const technique = { ...muscle.techniques[0], animation: 'animations/missing.glb' };

    const errors = validateContent(
      { muscles: [{ ...muscle, techniques: [technique] }] },
      (path) => path !== 'animations/missing.glb',
    );

    expect(errors).toEqual(['rhomboid: 手法 #1 動畫不存在 animations/missing.glb']);
  });

  it('缺少審核狀態時回報', () => {
    const { reviewed: _omitted, ...withoutReviewed } = rhomboidFixture();

    const errors = validateContent({ muscles: [withoutReviewed] }, allVideosExist);

    expect(errors).toEqual(['rhomboid: 缺少欄位 reviewed']);
  });

  it('缺少部位時回報', () => {
    const { region: _omitted, ...withoutRegion } = rhomboidFixture();

    expect(validateContent({ muscles: [withoutRegion] }, allVideosExist)).toEqual(['rhomboid: 缺少欄位 region']);
  });

  it('部位不在清單內時回報', () => {
    const errors = validateContent({ muscles: [{ ...rhomboidFixture(), region: '上背' }] }, allVideosExist);

    expect(errors).toEqual(['rhomboid: 部位不在清單內 上背']);
  });

  it('缺少分層時回報', () => {
    const { layer: _omitted, ...withoutLayer } = rhomboidFixture();

    expect(validateContent({ muscles: [withoutLayer] }, allVideosExist)).toEqual(['rhomboid: 缺少欄位 layer']);
  });

  it('分層不在清單內時回報', () => {
    const errors = validateContent({ muscles: [{ ...rhomboidFixture(), layer: '中層' }] }, allVideosExist);

    expect(errors).toEqual(['rhomboid: 分層不在清單內 中層']);
  });

  describe('只有名稱的條目', () => {
    const serratus = { id: 'serratus-anterior', nameZh: '前鋸肌', nameEn: 'Serratus anterior', region: '胸', layer: '淺層', meshes: ['Serratus anterior muscle'] };

    it('只需名稱、部位與分層，不需要教學內容', () => {
      expect(validateContent({ muscles: [], nameOnly: [serratus] }, allVideosExist)).toEqual([]);
    });

    it('缺少名稱欄位時回報', () => {
      const { nameZh: _omitted, ...withoutName } = serratus;

      expect(validateContent({ muscles: [], nameOnly: [withoutName] }, allVideosExist)).toEqual([
        'serratus-anterior: 缺少欄位 nameZh',
      ]);
    });

    it('部位或分層不在清單內時回報', () => {
      const errors = validateContent(
        { muscles: [], nameOnly: [{ ...serratus, region: '腹', layer: '中層' }] },
        allVideosExist,
      );

      expect(errors).toEqual(['serratus-anterior: 部位不在清單內 腹', 'serratus-anterior: 分層不在清單內 中層']);
    });

    it('與完整內容的肌肉 ID 重複時回報', () => {
      const errors = validateContent(
        { muscles: [rhomboidFixture()], nameOnly: [{ ...serratus, id: 'rhomboid' }] },
        allVideosExist,
      );

      expect(errors).toEqual(['rhomboid: ID 重複']);
    });
  });

  describe('網格對應', () => {
    it('沒有列出任何網格時回報', () => {
      const errors = validateContent({ muscles: [{ ...rhomboidFixture(), meshes: [] }] }, allVideosExist);

      expect(errors).toEqual(['rhomboid: 缺少欄位 meshes']);
    });

    it('同一個網格被兩塊肌肉使用時回報', () => {
      const errors = validateContent(
        {
          muscles: [rhomboidFixture()],
          nameOnly: [
            {
              id: 'other',
              nameZh: '其他',
              nameEn: 'Other',
              region: '背',
              layer: '深層',
              meshes: ['Rhomboid minor muscle'],
            },
          ],
        },
        allVideosExist,
      );

      expect(errors).toEqual(['other: 網格已被 rhomboid 使用 Rhomboid minor muscle']);
    });

    it('排除清單中的網格又被肌肉使用時回報', () => {
      const errors = validateContent(
        { muscles: [rhomboidFixture()], excludedMeshes: ['Platysma', 'Rhomboid major muscle'] },
        allVideosExist,
      );

      expect(errors).toEqual(['排除清單: 網格已被 rhomboid 使用 Rhomboid major muscle']);
    });
  });

  it('肌肉 ID 重複時回報', () => {
    const duplicate = { ...rhomboidFixture(), meshes: ['Another muscle'] };

    const errors = validateContent({ muscles: [rhomboidFixture(), duplicate] }, allVideosExist);

    expect(errors).toEqual(['rhomboid: ID 重複']);
  });

  it('手法影片不存在時回報路徑', () => {
    const errors = validateContent({ muscles: [{ ...rhomboidFixture(), stretches: [] }] }, () => false);

    expect(errors).toEqual(['rhomboid: 手法 #1 影片不存在 videos/placeholder.mp4']);
  });

  describe('研究實證', () => {
    const source = { label: 'Furlan 2015，Cochrane 系統性回顧', url: 'https://pubmed.ncbi.nlm.nih.gov/26329399/' };

    it('手法與拉伸可以附上完整的研究實證；「缺乏依據」可以沒有來源', () => {
      const muscle = rhomboidFixture();
      const technique = { ...muscle.techniques[0], evidence: { level: '低', summary: '短期止痛', sources: [source] } };
      const stretch = { ...muscle.stretches[0], evidence: { level: '缺乏依據', summary: '沒有專門研究', sources: [] } };

      expect(validateContent({ muscles: [{ ...muscle, techniques: [technique], stretches: [stretch] }] }, allVideosExist)).toEqual(
        [],
      );
    });

    it('等級不在清單內、缺少說明、有等級卻沒有來源時回報', () => {
      const muscle = rhomboidFixture();
      const technique = { ...muscle.techniques[0], evidence: { level: '高', summary: '', sources: [] } };

      expect(validateContent({ muscles: [{ ...muscle, techniques: [technique] }] }, allVideosExist)).toEqual([
        'rhomboid: 手法 #1 研究實證等級不在清單內 高',
        'rhomboid: 手法 #1 研究實證缺少說明',
        'rhomboid: 手法 #1 研究實證缺少來源',
      ]);
    });

    it('來源缺少標示或網址不是 https 時回報是第幾個來源', () => {
      const muscle = rhomboidFixture();
      const evidence = { level: '中等', summary: '說明', sources: [source, { label: '', url: 'pubmed/123' }] };
      const technique = { ...muscle.techniques[0], evidence };

      expect(validateContent({ muscles: [{ ...muscle, techniques: [technique] }] }, allVideosExist)).toEqual([
        'rhomboid: 手法 #1 研究實證來源 #2 缺少標示',
        'rhomboid: 手法 #1 研究實證來源 #2 網址必須是 https 開頭 pubmed/123',
      ]);
    });

    it('間接證據與臨床共識附上來源時通過，沒有來源時回報', () => {
      const muscle = rhomboidFixture();
      const technique = { ...muscle.techniques[0], evidence: { level: '間接證據', summary: '原研究對象是上斜方肌，推論到本部位', sources: [source] } };
      const stretch = { ...muscle.stretches[0], evidence: { level: '臨床共識', summary: '教材建議', sources: [] } };

      expect(validateContent({ muscles: [{ ...muscle, techniques: [technique], stretches: [stretch] }] }, allVideosExist)).toEqual([
        'rhomboid: 拉伸 #1 研究實證缺少來源',
      ]);
    });

    it('舊名稱「缺乏研究」已改名為「缺乏依據」，視為不在清單內', () => {
      const muscle = rhomboidFixture();
      const technique = { ...muscle.techniques[0], evidence: { level: '缺乏研究', summary: '沒有專門研究', sources: [] } };

      expect(validateContent({ muscles: [{ ...muscle, techniques: [technique] }] }, allVideosExist)).toEqual([
        'rhomboid: 手法 #1 研究實證等級不在清單內 缺乏研究',
        'rhomboid: 手法 #1 研究實證缺少來源',
      ]);
    });

    it('常見問題也可以附上研究實證，並同樣檢查', () => {
      const problem = problemFixture({ id: 'mouse-typing', evidence: { level: '很低', summary: '', sources: [source] } });

      expect(
        validateContent({ muscles: [rhomboidFixture()], areas: [areaFixture({ id: 'forearm-back' })], problems: [problem] }, allVideosExist),
      ).toEqual(['常見問題 mouse-typing: 研究實證缺少說明']);
    });
  });

  describe('按摩部位', () => {
    const muscles = [rhomboidFixture()];

    it('完整的部位沒有錯誤', () => {
      const areas = [areaFixture({ id: 'forearm-back', relatedMuscleIds: ['rhomboid'] })];

      expect(validateContent({ muscles, areas }, allVideosExist)).toEqual([]);
    });

    it('同一部位有兩個相同手法時，要用不同的 variant 區分，否則畫面上會出現兩個一樣的標題', () => {
      const [technique] = rhomboidFixture().techniques;
      const twoPresses = (a?: string, b?: string) => [
        areaFixture({ id: 'neck-back', techniques: [{ ...technique, variant: a }, { ...technique, variant: b }] }),
      ];

      expect(validateContent({ muscles, areas: twoPresses('放鬆', '激痛點') }, allVideosExist)).toEqual([]);
      expect(validateContent({ muscles, areas: twoPresses() }, allVideosExist)).toEqual([
        `部位 neck-back: 手法 #2 和前面的手法重複 ${technique.type}，要用 variant 區分`,
      ]);
    });

    it('基礎解剖或相關肌肉是空的時回報', () => {
      const areas = [areaFixture({ id: 'forearm-back', anatomy: [], relatedMuscleIds: [] })];

      expect(validateContent({ muscles, areas }, allVideosExist)).toEqual([
        '部位 forearm-back: 缺少欄位 anatomy',
        '部位 forearm-back: 缺少欄位 relatedMuscleIds',
      ]);
    });

    it('缺少必填欄位或沒有列出皮膚分區時回報', () => {
      const { summary: _omitted, ...withoutSummary } = areaFixture({ id: 'forearm-back', skinRegions: [] });

      const errors = validateContent({ muscles, areas: [withoutSummary] }, allVideosExist);

      expect(errors).toEqual(['部位 forearm-back: 缺少欄位 summary', '部位 forearm-back: 缺少欄位 skinRegions']);
    });

    it('部位分類不在清單內、手法缺欄位時回報', () => {
      const area = areaFixture({ id: 'forearm-back' });
      const { steps: _omitted, ...withoutSteps } = area.techniques[0];

      const errors = validateContent(
        { muscles, areas: [{ ...area, category: '頭', techniques: [withoutSteps] }] },
        allVideosExist,
      );

      expect(errors).toEqual(['部位 forearm-back: 部位分類不在清單內 頭', '部位 forearm-back: 手法 #1 缺少欄位 steps']);
    });

    it('相關肌肉不存在於目錄時回報', () => {
      const areas = [areaFixture({ id: 'forearm-back', relatedMuscleIds: ['rhomboid', 'no-such-muscle'] })];

      expect(validateContent({ muscles, areas }, allVideosExist)).toEqual([
        '部位 forearm-back: 相關肌肉不存在 no-such-muscle',
      ]);
    });

    it('只有名稱的部位只檢查名稱欄位', () => {
      const areas = [areaNameFixture({ id: 'wrist' })];

      expect(validateContent({ muscles, areas }, allVideosExist)).toEqual([]);
    });

    it('只填了一部分教學內容的部位視為完整部位，回報缺少的欄位', () => {
      const areas = [{ ...areaNameFixture({ id: 'wrist' }), summary: '簡介' }];

      expect(validateContent({ muscles, areas }, allVideosExist)).toEqual([
        '部位 wrist: 缺少欄位 techniques',
        '部位 wrist: 缺少欄位 stretches',
        '部位 wrist: 缺少欄位 anatomy',
        '部位 wrist: 缺少欄位 relatedMuscleIds',
        '部位 wrist: 缺少欄位 reviewed',
      ]);
    });

    it('不可點選清單中的皮膚分區又被部位使用時回報', () => {
      const areas = [areaFixture({ id: 'forearm-back', skinRegions: ['Posterior region of forearm'] })];

      const errors = validateContent(
        { muscles, areas, excludedSkinRegions: ['Umbilical region', 'Posterior region of forearm'] },
        allVideosExist,
      );

      expect(errors).toEqual(['不可點選清單: 皮膚分區已被 部位 forearm-back 使用 Posterior region of forearm']);
    });

    it('部位 ID 重複、同一個皮膚分區被兩個部位使用時回報', () => {
      const areas = [
        areaFixture({ id: 'forearm-back', skinRegions: ['Posterior region of forearm'] }),
        areaFixture({ id: 'forearm-back', skinRegions: ['Posterior region of wrist'] }),
        areaFixture({ id: 'wrist', skinRegions: ['Posterior region of wrist'] }),
      ];

      expect(validateContent({ muscles, areas }, allVideosExist)).toEqual([
        '部位 forearm-back: ID 重複',
        '部位 wrist: 皮膚分區已被 部位 forearm-back 使用 Posterior region of wrist',
      ]);
    });
  });

  describe('常見問題', () => {
    const muscles = [rhomboidFixture()];
    const areas = [areaFixture({ id: 'forearm-back' })];

    it('完整的常見問題沒有錯誤', () => {
      expect(validateContent({ muscles, areas, problems: [problemFixture({ id: 'mouse-typing' })] }, allVideosExist)).toEqual([]);
    });

    it('缺少必填欄位、步驟或注意事項是空的時回報', () => {
      const { symptoms: _omitted, ...withoutSymptoms } = problemFixture({ id: 'mouse-typing', steps: [], cautions: [] });

      expect(validateContent({ muscles, areas, problems: [withoutSymptoms] }, allVideosExist)).toEqual([
        '常見問題 mouse-typing: 缺少欄位 symptoms',
        '常見問題 mouse-typing: 缺少欄位 steps',
        '常見問題 mouse-typing: 缺少欄位 cautions',
      ]);
    });

    it('步驟缺少欄位、引用不存在的部位時回報是第幾步', () => {
      const problem = problemFixture({
        id: 'mouse-typing',
        steps: [
          { areaId: 'forearm-back', instruction: '做法', duration: '1 分鐘' },
          { areaId: 'no-such-area', instruction: '做法', duration: '' },
        ],
      });

      expect(validateContent({ muscles, areas, problems: [problem] }, allVideosExist)).toEqual([
        '常見問題 mouse-typing: 步驟 #2 缺少欄位 duration',
        '常見問題 mouse-typing: 步驟 #2 部位不存在 no-such-area',
      ]);
    });

    it('回家拉伸的部位不存在、或拉伸名稱不在該部位的拉伸清單中時回報', () => {
      const problem = problemFixture({
        id: 'mouse-typing',
        homeStretches: [
          { areaId: 'no-such-area', stretchName: '抱胸前伸' },
          { areaId: 'forearm-back', stretchName: '不存在的拉伸' },
        ],
      });

      expect(validateContent({ muscles, areas, problems: [problem] }, allVideosExist)).toEqual([
        '常見問題 mouse-typing: 回家拉伸 #1 部位不存在 no-such-area',
        '常見問題 mouse-typing: 回家拉伸 #2 拉伸不在 部位 forearm-back 的拉伸清單中 不存在的拉伸',
      ]);
    });

    it('常見問題 ID 重複時回報', () => {
      const problems = [problemFixture({ id: 'mouse-typing' }), problemFixture({ id: 'mouse-typing' })];

      expect(validateContent({ muscles, areas, problems }, allVideosExist)).toEqual(['常見問題 mouse-typing: ID 重複']);
    });
  });
});
