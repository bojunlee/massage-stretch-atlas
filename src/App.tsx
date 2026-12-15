import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { createCatalog, hasAreaContent } from './content/catalog';
import content from './content/muscles.json';
import areaContent from './content/areas.json';
import problemContent from './content/problems.json';
import type { CatalogArea, CatalogMuscle, ContentData } from './content/types';
import { initialSelection, selectionReducer, type PanelTab } from './selection/selection';
import { ProblemInfo, ProblemList } from './panel/Problems';
import { MuscleList } from './panel/MuscleList';
import { MuscleInfo } from './panel/MuscleInfo';
import { AreaList } from './panel/AreaList';
import { AreaInfo } from './panel/AreaInfo';
import { Viewer, type FocusRequest, type MeshInfo } from './scene/Viewer';

const catalog = createCatalog({ ...content, ...areaContent, ...problemContent } as ContentData);

function describeMesh(meshName: string): MeshInfo | undefined {
  const areaId = catalog.resolveAreaMesh(meshName);
  const area = areaId ? catalog.getArea(areaId) : undefined;
  if (area) return { id: area.id, label: area.nameZh };
  const id = catalog.resolveMesh(meshName);
  const muscle = id ? catalog.getMuscle(id) : undefined;
  return muscle && { id: muscle.id, label: muscle.nameZh, layer: muscle.layer };
}

const PANEL_TABS: { id: PanelTab; label: string }[] = [
  { id: 'list', label: '清單' },
  { id: 'faq', label: '常見問題' },
];

function relatedMusclesOf(area: CatalogArea): CatalogMuscle[] {
  if (!hasAreaContent(area)) return [];
  return area.relatedMuscleIds.flatMap((id) => catalog.getMuscle(id) ?? []);
}

export function App() {
  const [selection, dispatch] = useReducer(selectionReducer, initialSelection);
  const [focus, setFocus] = useState<FocusRequest | null>(null);
  const [footerOpen, setFooterOpen] = useState(true);
  const [listVersion, setListVersion] = useState(0);
  const selected = selection.selectedMuscleId ? catalog.getMuscle(selection.selectedMuscleId) : undefined;
  const selectedArea = selection.selectedAreaId ? catalog.getArea(selection.selectedAreaId) : undefined;
  const selectedProblem = selection.selectedProblemId ? catalog.getProblem(selection.selectedProblemId) : undefined;
  const isAreaMode = selection.mode === '按摩部位';
  const stepAreaIds = useMemo(
    () => (selectedProblem ? [...new Set(selectedProblem.steps.map((step) => step.areaId))] : []),
    [selectedProblem],
  );
  const panel = useRef<HTMLElement>(null);

  // 桌機上面板自己捲動：換肌肉或部位時回到頂端
  useEffect(() => {
    if (panel.current) panel.current.scrollTop = 0;
  }, [selection.selectedMuscleId, selection.selectedAreaId, selection.selectedProblemId]);

  // 手機上整頁捲動：只有從清單選取時才捲到資訊開頭，在 3D 上點選時不移開畫面
  useEffect(() => {
    if (focus) panel.current?.scrollIntoView({ block: 'start' });
  }, [focus]);

  const selectMuscle = (muscleId: string) => {
    const muscle = catalog.getMuscle(muscleId);
    if (muscle) dispatch({ type: 'select', muscleId, layer: muscle.layer });
  };

  const selectArea = (areaId: string) => dispatch({ type: 'selectArea', areaId });

  const focusOn = (id: string) => setFocus((prev) => ({ id, version: (prev?.version ?? 0) + 1 }));

  const selectFromList = (muscleId: string) => {
    selectMuscle(muscleId);
    focusOn(muscleId);
  };

  const selectAreaFromList = (areaId: string) => {
    selectArea(areaId);
    focusOn(areaId);
  };

  const openRelatedMuscle = (muscleId: string) => {
    const muscle = catalog.getMuscle(muscleId);
    if (!muscle) return;
    dispatch({ type: 'followLink', target: { kind: 'muscle', muscleId, layer: muscle.layer } });
    focusOn(muscleId);
  };

  // 常見問題的步驟與回家拉伸都是連結：推入返回歷程，並把鏡頭轉到部位
  const openArea = (areaId: string, tab?: 'stretch') => {
    dispatch({ type: 'followLink', target: { kind: 'area', areaId, tab } });
    focusOn(areaId);
  };

  // 返回按鈕：歷程最後一筆是上一步；沒有歷程就回到目前頁籤的列表
  const previous = selection.history.at(-1);
  const previousId = previous?.selectedAreaId ?? previous?.selectedMuscleId;
  const previousName = previous?.selectedAreaId
    ? catalog.getArea(previous.selectedAreaId)?.nameZh
    : previous?.selectedMuscleId
      ? catalog.getMuscle(previous.selectedMuscleId)?.nameZh
      : previous?.selectedProblemId
        ? catalog.getProblem(previous.selectedProblemId)?.title
        : undefined;
  const goBack = () => {
    dispatch({ type: 'back' });
    if (previousId) focusOn(previousId);
  };
  const backButton = (
    <button type="button" className="back-to-list" onClick={goBack}>
      ← 返回{previousName ?? (selection.panelTab === 'faq' ? '常見問題' : '清單')}
    </button>
  );
  const showingDetail = selected !== undefined || selectedArea !== undefined || selectedProblem !== undefined;

  return (
    <div className="layout">
      <aside ref={panel} className="panel">
        <h1 className="site-title">肌肉按摩與拉伸指引</h1>
        <div role="tablist" aria-label="左側面板" className="panel-tabs" hidden={showingDetail}>
          {PANEL_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selection.panelTab === tab.id}
              onClick={() => dispatch({ type: 'setPanelTab', tab: tab.id })}
            >
              {tab.label}
            </button>
          ))}
        </div>
        {/* 用下拉選單切換顯示模式時重新建立清單，清空搜尋關鍵字與展開狀態；選取肌肉自動切層時不清空 */}
        {/* 兩個清單都保持掛載，只隱藏目前模式用不到的那個：從部位跳到相關肌肉再返回時，部位清單的搜尋關鍵字還在 */}
        <div key={listVersion} hidden={showingDetail || selection.panelTab !== 'list'}>
          <div hidden={!isAreaMode}>
            <AreaList catalog={catalog} selectedId={selection.selectedAreaId} onSelect={selectAreaFromList} />
          </div>
          <div hidden={isAreaMode}>
            <MuscleList catalog={catalog} selectedId={selection.selectedMuscleId} onSelect={selectFromList} />
          </div>
        </div>
        {!showingDetail && selection.panelTab === 'faq' && (
          <ProblemList catalog={catalog} onSelect={(problemId) => dispatch({ type: 'selectProblem', problemId })} />
        )}
        {selectedProblem && (
          <>
            {backButton}
            <ProblemInfo
              problem={selectedProblem}
              areaName={(areaId) => catalog.getArea(areaId)?.nameZh ?? areaId}
              onOpenArea={(areaId) => openArea(areaId)}
              onOpenStretch={(areaId) => openArea(areaId, 'stretch')}
            />
          </>
        )}
        {selectedArea && (
          <>
            {backButton}
            <AreaInfo
              area={selectedArea}
              relatedMuscles={relatedMusclesOf(selectedArea)}
              onOpenMuscle={openRelatedMuscle}
              activeTab={selection.activeTab}
              onSelectTab={(tab) => dispatch({ type: 'selectTab', tab })}
            />
          </>
        )}
        {selected && (
          <>
            {backButton}
            <MuscleInfo
              muscle={selected}
              activeTab={selection.activeTab}
              onSelectTab={(tab) => dispatch({ type: 'selectTab', tab })}
            />
          </>
        )}
      </aside>
      <Viewer
        describeMesh={describeMesh}
        selectedId={isAreaMode ? selection.selectedAreaId : selection.selectedMuscleId}
        highlightedIds={stepAreaIds}
        onSelect={isAreaMode ? selectArea : selectMuscle}
        focus={focus}
        mode={selection.mode}
        hiddenMuscleIds={selection.hiddenMuscleIds}
        onSetMode={(mode) => {
          dispatch({ type: 'setMode', mode });
          setListVersion((v) => v + 1);
        }}
        onHideSelected={() => selection.selectedMuscleId && dispatch({ type: 'hide', muscleId: selection.selectedMuscleId })}
        onShowAll={() => dispatch({ type: 'showAll' })}
      />
      {/* 只在這次瀏覽關閉，重新整理後再出現：聲明與模型授權標示每次造訪都看得到 */}
      {footerOpen && (
        <footer className="footer">
          <div className="footer-text">
            <span>僅供專業參考，非醫療建議</span>
            <span className="attribution">
              3D 模型：
              <a href="https://www.z-anatomy.com/" target="_blank" rel="noreferrer">
                Z-Anatomy
              </a>
              （CC BY-SA 4.0），衍生自 BodyParts3D, The Database Center for Life Science（CC BY-SA 2.1 Japan）
            </span>
          </div>
          <button type="button" className="footer-close" aria-label="關閉聲明" onClick={() => setFooterOpen(false)}>
            ×
          </button>
        </footer>
      )}
    </div>
  );
}
