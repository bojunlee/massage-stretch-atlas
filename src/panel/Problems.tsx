import type { Catalog } from '../content/catalog';
import type { Problem } from '../content/types';
import { EvidenceNote } from './EvidenceNote';

export function ProblemList({ catalog, onSelect }: { catalog: Catalog; onSelect: (problemId: string) => void }) {
  return (
    <nav aria-label="常見問題" className="problem-nav">
      <ul className="problem-list">
        {catalog.listProblems().map((problem) => (
          <li key={problem.id}>
            <button type="button" onClick={() => onSelect(problem.id)}>
              {problem.title}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}

interface InfoProps {
  problem: Problem;
  areaName: (areaId: string) => string;
  /** 點步驟中的部位：切到按摩部位模式並選取 */
  onOpenArea: (areaId: string) => void;
  /** 點回家拉伸：選取部位並直接打開拉伸分頁 */
  onOpenStretch: (areaId: string) => void;
}

export function ProblemInfo({ problem, areaName, onOpenArea, onOpenStretch }: InfoProps) {
  return (
    <section aria-label="常見問題內容" className="muscle-info problem-info">
      <h2>{problem.title}</h2>
      {!problem.reviewed && <p className="draft-badge">草稿・未經專業審核</p>}

      <h3>常見症狀</h3>
      <ul>
        {problem.symptoms.map((symptom, i) => (
          <li key={i}>{symptom}</li>
        ))}
      </ul>

      <h3>按摩順序</h3>
      <ol className="problem-steps" aria-label="按摩順序">
        {problem.steps.map((step, i) => (
          <li key={i}>
            <button type="button" className="area-link" onClick={() => onOpenArea(step.areaId)}>
              {areaName(step.areaId)}
            </button>
            <span className="step-instruction">{step.instruction}</span>
            <span className="step-duration">{step.duration}</span>
          </li>
        ))}
      </ol>

      <h3>建議回家做的拉伸</h3>
      <ul className="home-stretches" aria-label="回家拉伸">
        {problem.homeStretches.map((home, i) => (
          <li key={i}>
            <button type="button" className="area-link" onClick={() => onOpenStretch(home.areaId)}>
              {home.stretchName}
            </button>
            <span className="step-duration">{areaName(home.areaId)}</span>
          </li>
        ))}
      </ul>

      <h3>注意事項</h3>
      <ul>
        {problem.cautions.map((caution, i) => (
          <li key={i}>{caution}</li>
        ))}
      </ul>

      {problem.evidence && <EvidenceNote evidence={problem.evidence} title="研究怎麼說" />}
    </section>
  );
}
