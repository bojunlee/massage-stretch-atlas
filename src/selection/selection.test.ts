import { describe, expect, it } from 'vitest';
import type { Layer } from '../content/types';
import { initialSelection, selectionReducer, type SelectionState } from './selection';

function select(state: SelectionState, muscleId: string, layer: Layer = '淺層') {
  return selectionReducer(state, { type: 'select', muscleId, layer });
}

describe('選取狀態', () => {
  it('一開始沒有選取任何肌肉', () => {
    expect(initialSelection.selectedMuscleId).toBeNull();
  });

  it('選取肌肉後記錄該肌肉 ID，再選另一塊會換成新的', () => {
    const first = select(initialSelection, 'deltoid');
    const second = select(first, 'trapezius');

    expect(first.selectedMuscleId).toBe('deltoid');
    expect(second.selectedMuscleId).toBe('trapezius');
  });

  it('預設分頁是按摩，可以切換到拉伸', () => {
    const selected = select(initialSelection, 'deltoid');
    const switched = selectionReducer(selected, { type: 'selectTab', tab: 'stretch' });

    expect(selected.activeTab).toBe('massage');
    expect(switched.activeTab).toBe('stretch');
  });

  it('選取另一塊肌肉時分頁回到按摩', () => {
    let state = select(initialSelection, 'deltoid');
    state = selectionReducer(state, { type: 'selectTab', tab: 'stretch' });
    state = select(state, 'trapezius');

    expect(state.activeTab).toBe('massage');
  });

  it('取消選取後沒有選取任何肌肉，顯示模式與隱藏清單不變', () => {
    let state = select(initialSelection, 'rhomboid', '深層');
    state = selectionReducer(state, { type: 'hide', muscleId: 'trapezius' });
    state = selectionReducer(state, { type: 'deselect' });

    expect(state.selectedMuscleId).toBeNull();
    expect(state.mode).toBe('肌肉・深層');
    expect(state.hiddenMuscleIds).toEqual(['trapezius']);
  });

  describe('顯示模式', () => {
    it('預設是按摩部位，可以切換到肌肉・淺層、肌肉・深層再切回來', () => {
      const shallow = selectionReducer(initialSelection, { type: 'setMode', mode: '肌肉・淺層' });
      const deep = selectionReducer(shallow, { type: 'setMode', mode: '肌肉・深層' });
      const back = selectionReducer(deep, { type: 'setMode', mode: '按摩部位' });

      expect(initialSelection.mode).toBe('按摩部位');
      expect(shallow.mode).toBe('肌肉・淺層');
      expect(deep.mode).toBe('肌肉・深層');
      expect(back.mode).toBe('按摩部位');
    });

    it('切換顯示模式時清除選取的肌肉或部位，隱藏清單保留', () => {
      let muscle = select(initialSelection, 'rhomboid', '深層');
      muscle = selectionReducer(muscle, { type: 'hide', muscleId: 'trapezius' });
      muscle = selectionReducer(muscle, { type: 'setMode', mode: '按摩部位' });
      let area = selectionReducer(initialSelection, { type: 'selectArea', areaId: 'forearm-back' });
      area = selectionReducer(area, { type: 'setMode', mode: '肌肉・淺層' });

      expect(muscle.selectedMuscleId).toBeNull();
      expect(muscle.hiddenMuscleIds).toEqual(['trapezius']);
      expect(area.selectedAreaId).toBeNull();
    });

    it('選取另一層的肌肉時自動切換到那一層的顯示模式', () => {
      const deep = select(initialSelection, 'rhomboid', '深層');
      const shallow = select(deep, 'trapezius', '淺層');

      expect(deep.mode).toBe('肌肉・深層');
      expect(shallow.mode).toBe('肌肉・淺層');
    });
  });

  describe('隱藏', () => {
    it('一開始沒有隱藏任何肌肉；隱藏後記錄，重複隱藏不會重複記錄', () => {
      let state = selectionReducer(initialSelection, { type: 'hide', muscleId: 'trapezius' });
      state = selectionReducer(state, { type: 'hide', muscleId: 'trapezius' });

      expect(initialSelection.hiddenMuscleIds).toEqual([]);
      expect(state.hiddenMuscleIds).toEqual(['trapezius']);
    });

    it('全部顯示會清空隱藏清單', () => {
      let state = selectionReducer(initialSelection, { type: 'hide', muscleId: 'trapezius' });
      state = selectionReducer(state, { type: 'hide', muscleId: 'deltoid' });
      state = selectionReducer(state, { type: 'showAll' });

      expect(state.hiddenMuscleIds).toEqual([]);
    });

    it('選取被隱藏的肌肉時自動取消隱藏，其他被隱藏的維持隱藏', () => {
      let state = selectionReducer(initialSelection, { type: 'hide', muscleId: 'trapezius' });
      state = selectionReducer(state, { type: 'hide', muscleId: 'deltoid' });
      state = select(state, 'trapezius');

      expect(state.hiddenMuscleIds).toEqual(['deltoid']);
    });
  });

  describe('按摩部位', () => {
    it('一開始沒有選取任何部位', () => {
      expect(initialSelection.selectedAreaId).toBeNull();
    });

    it('選取部位時切到按摩部位模式、分頁回到按摩，並取消選取的肌肉', () => {
      let state = select(initialSelection, 'rhomboid', '深層');
      state = selectionReducer(state, { type: 'selectTab', tab: 'stretch' });
      state = selectionReducer(state, { type: 'selectArea', areaId: 'forearm-back' });

      expect(state.selectedAreaId).toBe('forearm-back');
      expect(state.selectedMuscleId).toBeNull();
      expect(state.mode).toBe('按摩部位');
      expect(state.activeTab).toBe('massage');
    });

    it('選取肌肉時取消選取的部位；取消選取會清除兩者', () => {
      const area = selectionReducer(initialSelection, { type: 'selectArea', areaId: 'forearm-back' });
      const muscle = select(area, 'rhomboid', '深層');
      const cleared = selectionReducer(area, { type: 'deselect' });

      expect(muscle.selectedAreaId).toBeNull();
      expect(muscle.selectedMuscleId).toBe('rhomboid');
      expect(cleared.selectedAreaId).toBeNull();
    });
  });

  describe('返回歷程', () => {
    const atArea = selectionReducer(initialSelection, { type: 'selectArea', areaId: 'forearm-back' });

    it('一開始沒有歷程；從清單直接選取也不會推入歷程', () => {
      expect(initialSelection.history).toEqual([]);
      expect(atArea.history).toEqual([]);
    });

    it('從部位點相關肌肉：推入一筆部位畫面，切到肌肉所在的層並選取、取消隱藏', () => {
      let state = selectionReducer(atArea, { type: 'hide', muscleId: 'supinator' });
      state = selectionReducer(state, { type: 'selectTab', tab: 'anatomy' });
      state = selectionReducer(state, { type: 'followLink', target: { kind: 'muscle', muscleId: 'supinator', layer: '深層' } });

      expect(state.selectedMuscleId).toBe('supinator');
      expect(state.selectedAreaId).toBeNull();
      expect(state.mode).toBe('肌肉・深層');
      expect(state.activeTab).toBe('massage');
      expect(state.hiddenMuscleIds).toEqual([]);
      expect(state.history).toHaveLength(1);
      expect(state.history[0]).toMatchObject({ selectedAreaId: 'forearm-back', mode: '按摩部位', activeTab: 'anatomy' });
    });

    it('返回彈出一筆並恢復顯示模式、選取與分頁；歷程空了再返回就回到清單', () => {
      let state = selectionReducer(atArea, { type: 'selectTab', tab: 'anatomy' });
      state = selectionReducer(state, { type: 'followLink', target: { kind: 'muscle', muscleId: 'supinator', layer: '深層' } });
      state = selectionReducer(state, { type: 'back' });

      expect(state.selectedAreaId).toBe('forearm-back');
      expect(state.selectedMuscleId).toBeNull();
      expect(state.mode).toBe('按摩部位');
      expect(state.activeTab).toBe('anatomy');
      expect(state.history).toEqual([]);

      state = selectionReducer(state, { type: 'back' });

      expect(state.selectedAreaId).toBeNull();
      expect(state.mode).toBe('按摩部位');
    });

    it('連結可以一層一層推入，返回時一層一層退回', () => {
      let state = selectionReducer(atArea, { type: 'followLink', target: { kind: 'muscle', muscleId: 'supinator', layer: '深層' } });
      state = selectionReducer(state, { type: 'followLink', target: { kind: 'area', areaId: 'elbow' } });
      state = selectionReducer(state, { type: 'back' });

      expect(state.selectedMuscleId).toBe('supinator');
      expect(state.history).toHaveLength(1);
    });

    it('連到部位時可以直接打開指定分頁', () => {
      const state = selectionReducer(initialSelection, {
        type: 'followLink',
        target: { kind: 'area', areaId: 'forearm-back', tab: 'stretch' },
      });

      expect(state.selectedAreaId).toBe('forearm-back');
      expect(state.activeTab).toBe('stretch');
    });

    it('用下拉選單切換模式、從清單或 3D 直接選取、取消選取都會清除歷程', () => {
      const linked = selectionReducer(atArea, { type: 'followLink', target: { kind: 'muscle', muscleId: 'supinator', layer: '深層' } });

      expect(selectionReducer(linked, { type: 'setMode', mode: '按摩部位' }).history).toEqual([]);
      expect(select(linked, 'deltoid').history).toEqual([]);
      expect(selectionReducer(linked, { type: 'selectArea', areaId: 'wrist' }).history).toEqual([]);
      expect(selectionReducer(linked, { type: 'deselect' }).history).toEqual([]);
    });
  });

  describe('常見問題', () => {
    const faq = selectionReducer(initialSelection, { type: 'setPanelTab', tab: 'faq' });
    const atProblem = selectionReducer(faq, { type: 'selectProblem', problemId: 'mouse-typing' });

    it('左側頁籤預設是清單，可以切到常見問題', () => {
      expect(initialSelection.panelTab).toBe('list');
      expect(faq.panelTab).toBe('faq');
    });

    it('切換頁籤會清除選取的部位、肌肉、常見問題與返回歷程', () => {
      let state = selectionReducer(atProblem, { type: 'followLink', target: { kind: 'area', areaId: 'forearm-back' } });
      state = selectionReducer(state, { type: 'setPanelTab', tab: 'list' });

      expect(state.selectedAreaId).toBeNull();
      expect(state.selectedProblemId).toBeNull();
      expect(state.history).toEqual([]);
    });

    it('看常見問題時在 3D 上點了其他部位，返回會回到該常見問題，而不是常見問題列表', () => {
      let state = selectionReducer(faq, { type: 'selectProblem', problemId: 'sitting' });
      state = selectionReducer(state, { type: 'selectArea', areaId: 'forearm-back' });

      expect(state.selectedAreaId).toBe('forearm-back');

      state = selectionReducer(state, { type: 'back' });

      expect(state.selectedProblemId).toBe('sitting');
      expect(state.selectedAreaId).toBeNull();
      expect(state.mode).toBe('按摩部位');
    });

    it('打開常見問題會切到按摩部位模式，3D 才看得到要按的部位', () => {
      const inMuscleMode = selectionReducer(faq, { type: 'setMode', mode: '肌肉・深層' });

      const state = selectionReducer(inMuscleMode, { type: 'selectProblem', problemId: 'sitting' });

      expect(state.selectedProblemId).toBe('sitting');
      expect(state.mode).toBe('按摩部位');
    });

    it('步驟連結切到按摩部位模式並選取部位；返回回到該常見問題，再返回回到常見問題列表', () => {
      let state = selectionReducer(atProblem, { type: 'setMode', mode: '肌肉・淺層' });
      state = selectionReducer(state, { type: 'selectProblem', problemId: 'mouse-typing' });
      state = selectionReducer(state, { type: 'followLink', target: { kind: 'area', areaId: 'forearm-back' } });

      expect(state.selectedAreaId).toBe('forearm-back');
      expect(state.selectedProblemId).toBeNull();
      expect(state.mode).toBe('按摩部位');

      state = selectionReducer(state, { type: 'back' });

      expect(state.selectedProblemId).toBe('mouse-typing');
      expect(state.selectedAreaId).toBeNull();

      state = selectionReducer(state, { type: 'back' });

      expect(state.selectedProblemId).toBeNull();
      expect(state.panelTab).toBe('faq');
    });

    it('回家拉伸連結選取部位並直接打開拉伸分頁', () => {
      const state = selectionReducer(atProblem, {
        type: 'followLink',
        target: { kind: 'area', areaId: 'forearm-back', tab: 'stretch' },
      });

      expect(state.activeTab).toBe('stretch');
      expect(state.history.at(-1)?.selectedProblemId).toBe('mouse-typing');
    });

    it('常見問題 → 部位 → 相關肌肉，可以一路返回', () => {
      let state = selectionReducer(atProblem, { type: 'followLink', target: { kind: 'area', areaId: 'forearm-back' } });
      state = selectionReducer(state, { type: 'followLink', target: { kind: 'muscle', muscleId: 'supinator', layer: '深層' } });
      state = selectionReducer(state, { type: 'back' });
      state = selectionReducer(state, { type: 'back' });

      expect(state.selectedProblemId).toBe('mouse-typing');
      expect(state.history).toEqual([]);
    });

    it('從清單或 3D 直接選取部位、肌肉時，取消選取的常見問題', () => {
      expect(selectionReducer(atProblem, { type: 'selectArea', areaId: 'wrist' }).selectedProblemId).toBeNull();
      expect(select(atProblem, 'deltoid').selectedProblemId).toBeNull();
    });
  });
});
