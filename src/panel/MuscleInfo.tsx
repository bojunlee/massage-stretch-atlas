import type { ReactNode } from 'react';
import { hasContent } from '../content/catalog';
import type { CatalogMuscle, Muscle, Stretch, Technique } from '../content/types';
import type { InfoTab } from '../selection/selection';
import { EvidenceNote } from './EvidenceNote';

export interface TabProps {
  activeTab: InfoTab;
  onSelectTab: (tab: InfoTab) => void;
}

const TABS: { id: InfoTab; label: string }[] = [
  // 基礎解剖分頁只有部位才有，由 TeachingTabs 依 anatomy 加上
  { id: 'massage', label: '按摩教學' },
  { id: 'stretch', label: '拉伸教學' },
];

export function MuscleInfo({ muscle, ...tabProps }: TabProps & { muscle: CatalogMuscle }) {
  return (
    <section aria-label="肌肉資訊" className="muscle-info">
      <h2>
        {muscle.nameZh} {muscle.nameEn}
      </h2>
      {hasContent(muscle) ? (
        <MuscleDetail muscle={muscle} {...tabProps} />
      ) : (
        <p className="under-construction">內容建置中</p>
      )}
    </section>
  );
}

function MuscleDetail({ muscle, ...tabProps }: TabProps & { muscle: Muscle }) {
  return (
    <>
      {!muscle.reviewed && <p className="draft-badge">草稿・未經專業審核</p>}
      <dl className="anatomy">
        <dt>起點</dt>
        <dd>{muscle.origin}</dd>
        <dt>止點</dt>
        <dd>{muscle.insertion}</dd>
        <dt>功能</dt>
        <dd>{muscle.action}</dd>
      </dl>
      <TeachingTabs techniques={muscle.techniques} stretches={muscle.stretches} {...tabProps} />
    </>
  );
}

/** 按摩教學、拉伸教學兩個分頁；傳入 anatomy 時加上第三個「基礎解剖」分頁（部位才有） */
export function TeachingTabs({
  techniques,
  stretches,
  anatomy,
  activeTab,
  onSelectTab,
}: TabProps & { techniques: Technique[]; stretches: Stretch[]; anatomy?: ReactNode }) {
  const tabs = anatomy ? [...TABS, { id: 'anatomy' as const, label: '基礎解剖' }] : TABS;
  return (
    <>
      <div role="tablist" className="tabs">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={tab.id === activeTab}
            aria-controls={`panel-${tab.id}`}
            onClick={() => onSelectTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${activeTab}`} aria-labelledby={`tab-${activeTab}`}>
        {activeTab === 'anatomy' && anatomy
          ? anatomy
          : activeTab === 'stretch'
            ? stretches.map((stretch, i) => <StretchCard key={i} stretch={stretch} />)
            : techniques.map((technique, i) => <TechniqueCard key={i} technique={technique} />)}
      </div>
    </>
  );
}

function LoopVideo({ path }: { path: string }) {
  return <video src={`${import.meta.env.BASE_URL}${path}`} autoPlay loop muted playsInline />;
}

function TechniqueCard({ technique }: { technique: Technique }) {
  return (
    <article className="card">
      <h3>
        {technique.type}
        {technique.variant && `（${technique.variant}）`}
      </h3>
      <LoopVideo path={technique.video} />
      <p>
        <strong>客人姿勢：</strong>
        {technique.clientPosition}
      </p>
      <ol>
        {technique.steps.map((step, i) => (
          <li key={i}>{step}</li>
        ))}
      </ol>
      <p>
        <strong>力道與時間：</strong>
        {technique.pressureAndDuration}
      </p>
      <p>
        <strong>禁忌與注意事項</strong>
      </p>
      <ul>
        {technique.contraindications.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
      {technique.evidence && <EvidenceNote evidence={technique.evidence} />}
    </article>
  );
}

function StretchCard({ stretch }: { stretch: Stretch }) {
  return (
    <article className="card">
      <h3>{stretch.name}</h3>
      <LoopVideo path={stretch.video} />
      <p className="dosage">
        <span>維持 {stretch.holdSeconds} 秒</span>
        <span>
          {stretch.reps} 次 × {stretch.sets} 組
        </span>
      </p>
      <ol>
        {stretch.steps.map((step, i) => (
          <li key={i}>{step}</li>
        ))}
      </ol>
      <p>
        <strong>注意事項</strong>
      </p>
      <ul>
        {stretch.cautions.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
      {stretch.evidence && <EvidenceNote evidence={stretch.evidence} />}
    </article>
  );
}
