import type { Catalog } from '../content/catalog';
import type { CatalogMuscle } from '../content/types';
import { PickList, type PickItem } from './PickList';

interface Props {
  catalog: Catalog;
  selectedId: string | null;
  onSelect: (muscleId: string) => void;
}

const toItem = (muscle: CatalogMuscle): PickItem => ({ id: muscle.id, name: muscle.nameZh });

export function MuscleList({ catalog, selectedId, onSelect }: Props) {
  return (
    <PickList
      label="肌肉清單"
      searchLabel="搜尋肌肉"
      placeholder="搜尋肌肉（中文、英文或俗名）"
      emptyText="找不到符合的肌肉"
      groups={catalog.groupByRegion().map((g) => ({ title: g.region, items: g.muscles.map(toItem) }))}
      search={(query) => catalog.search(query).map(toItem)}
      selectedId={selectedId}
      onSelect={onSelect}
    />
  );
}
