import type { Catalog } from '../content/catalog';
import type { CatalogArea } from '../content/types';
import { PickList, type PickItem } from './PickList';

interface Props {
  catalog: Catalog;
  selectedId: string | null;
  onSelect: (areaId: string) => void;
}

const toItem = (area: CatalogArea): PickItem => ({ id: area.id, name: area.nameZh });

export function AreaList({ catalog, selectedId, onSelect }: Props) {
  return (
    <PickList
      label="部位清單"
      searchLabel="搜尋部位"
      placeholder="搜尋部位（例如：小手臂、手腕）"
      emptyText={(query) =>
        catalog.search(query).length > 0 ? '這是肌肉名稱，請切換到肌肉模式' : '找不到符合的部位'
      }
      groups={catalog.groupAreasByCategory().map((g) => ({ title: g.category, items: g.areas.map(toItem) }))}
      search={(query) => catalog.searchAreas(query).map(toItem)}
      selectedId={selectedId}
      onSelect={onSelect}
    />
  );
}
