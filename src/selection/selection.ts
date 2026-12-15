import type { Layer } from '../content/types';

export type InfoTab = 'massage' | 'stretch' | 'anatomy';

export const DISPLAY_MODES = ['按摩部位', '肌肉・淺層', '肌肉・深層'] as const;
export type DisplayMode = (typeof DISPLAY_MODES)[number];

function muscleModeOf(layer: Layer): DisplayMode {
  return layer === '深層' ? '肌肉・深層' : '肌肉・淺層';
}

/** 左側最上方的頁籤 */
export type PanelTab = 'list' | 'faq';

/** 左側面板當下顯示的畫面；返回歷程記錄的就是這一份 */
export interface View {
  mode: DisplayMode;
  selectedMuscleId: string | null;
  selectedAreaId: string | null;
  /** 正在看的常見問題（只有在沒有選取部位或肌肉時顯示） */
  selectedProblemId: string | null;
  activeTab: InfoTab;
}

export interface SelectionState extends View {
  panelTab: PanelTab;
  hiddenMuscleIds: string[];
  /** 透過連結跳轉時推入來源畫面，返回時彈出；最後一筆是上一步 */
  history: View[];
}

export type LinkTarget =
  | { kind: 'muscle'; muscleId: string; layer: Layer }
  | { kind: 'area'; areaId: string; tab?: InfoTab };

export type SelectionAction =
  | { type: 'select'; muscleId: string; layer: Layer }
  | { type: 'selectArea'; areaId: string }
  | { type: 'selectProblem'; problemId: string }
  | { type: 'setPanelTab'; tab: PanelTab }
  | { type: 'followLink'; target: LinkTarget }
  | { type: 'back' }
  | { type: 'deselect' }
  | { type: 'selectTab'; tab: InfoTab }
  | { type: 'setMode'; mode: DisplayMode }
  | { type: 'hide'; muscleId: string }
  | { type: 'showAll' };

export const initialSelection: SelectionState = {
  selectedMuscleId: null,
  selectedAreaId: null,
  selectedProblemId: null,
  activeTab: 'massage',
  mode: '按摩部位',
  panelTab: 'list',
  hiddenMuscleIds: [],
  history: [],
};

const NOTHING_SELECTED = { selectedMuscleId: null, selectedAreaId: null, selectedProblemId: null } as const;

function currentView(state: SelectionState): View {
  const { mode, selectedMuscleId, selectedAreaId, selectedProblemId, activeTab } = state;
  return { mode, selectedMuscleId, selectedAreaId, selectedProblemId, activeTab };
}

function selectMuscle(state: SelectionState, muscleId: string, layer: Layer): SelectionState {
  return {
    ...state,
    ...NOTHING_SELECTED,
    selectedMuscleId: muscleId,
    activeTab: 'massage',
    mode: muscleModeOf(layer),
    hiddenMuscleIds: state.hiddenMuscleIds.filter((id) => id !== muscleId),
  };
}

function selectArea(state: SelectionState, areaId: string, tab: InfoTab = 'massage'): SelectionState {
  return { ...state, ...NOTHING_SELECTED, selectedAreaId: areaId, activeTab: tab, mode: '按摩部位' };
}

export function selectionReducer(state: SelectionState, action: SelectionAction): SelectionState {
  switch (action.type) {
    // 從清單或 3D 直接選取：重新開始，不保留返回歷程
    case 'select':
      return { ...selectMuscle(state, action.muscleId, action.layer), history: [] };
    // 例外：看常見問題時清單是隱藏的，只能從 3D 點，點完要能返回該常見問題
    case 'selectArea':
      return {
        ...selectArea(state, action.areaId),
        history: state.selectedProblemId ? [...state.history, currentView(state)] : [],
      };
    case 'selectProblem':
      return { ...state, ...NOTHING_SELECTED, selectedProblemId: action.problemId, mode: '按摩部位', history: [] };
    case 'setPanelTab':
      return { ...state, ...NOTHING_SELECTED, panelTab: action.tab, history: [] };
    case 'followLink': {
      const history = [...state.history, currentView(state)];
      const { target } = action;
      return target.kind === 'muscle'
        ? { ...selectMuscle(state, target.muscleId, target.layer), history }
        : { ...selectArea(state, target.areaId, target.tab), history };
    }
    case 'back': {
      const previous = state.history.at(-1);
      if (!previous) return { ...state, ...NOTHING_SELECTED };
      return { ...state, ...previous, history: state.history.slice(0, -1) };
    }
    case 'deselect':
      return { ...state, ...NOTHING_SELECTED, history: [] };
    case 'selectTab':
      return { ...state, activeTab: action.tab };
    case 'setMode':
      return { ...state, ...NOTHING_SELECTED, mode: action.mode, history: [] };
    case 'hide':
      return state.hiddenMuscleIds.includes(action.muscleId)
        ? state
        : { ...state, hiddenMuscleIds: [...state.hiddenMuscleIds, action.muscleId] };
    case 'showAll':
      return { ...state, hiddenMuscleIds: [] };
  }
}
