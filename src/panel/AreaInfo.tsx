import { hasAreaContent } from '../content/catalog';
import type { Area, CatalogArea, CatalogMuscle } from '../content/types';
import { TeachingTabs, type TabProps } from './MuscleInfo';

interface Props extends TabProps {
  area: CatalogArea;
  /** 相關肌肉（已從目錄查好，順序同內容） */
  relatedMuscles: CatalogMuscle[];
  onOpenMuscle: (muscleId: string) => void;
}

export function AreaInfo({ area, relatedMuscles, onOpenMuscle, ...tabProps }: Props) {
  return (
    <section aria-label="部位資訊" className="muscle-info">
      <h2>{area.nameZh}</h2>
      {hasAreaContent(area) ? (
        <>
          {!area.reviewed && <p className="draft-badge">草稿・未經專業審核</p>}
          <p className="area-summary">{area.summary}</p>
          <TeachingTabs
            techniques={area.techniques}
            stretches={area.stretches}
            anatomy={<AreaAnatomy area={area} relatedMuscles={relatedMuscles} onOpenMuscle={onOpenMuscle} />}
            {...tabProps}
          />
        </>
      ) : (
        <p className="under-construction">內容建置中</p>
      )}
    </section>
  );
}

function AreaAnatomy({ area, relatedMuscles, onOpenMuscle }: { area: Area } & Omit<Props, 'area' | keyof TabProps>) {
  return (
    <div className="area-anatomy">
      {area.anatomy.map((paragraph, i) => (
        <p key={i}>{paragraph}</p>
      ))}
      <h3>相關肌肉</h3>
      <ul className="related-muscles" aria-label="相關肌肉">
        {relatedMuscles.map((muscle) => (
          <li key={muscle.id}>
            <button type="button" onClick={() => onOpenMuscle(muscle.id)}>
              {muscle.nameZh} <span className="name-en">{muscle.nameEn}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
