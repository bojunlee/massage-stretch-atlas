import { useState } from 'react';

export interface PickItem {
  id: string;
  name: string;
}

export interface PickGroup {
  title: string;
  items: PickItem[];
}

interface Props {
  label: string;
  searchLabel: string;
  placeholder: string;
  /** 搜尋沒有結果時顯示的文字；可依關鍵字決定（例如部位模式搜到肌肉名稱時提示切換模式） */
  emptyText: string | ((query: string) => string);
  groups: PickGroup[];
  search: (query: string) => PickItem[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export function PickList({ label, searchLabel, placeholder, emptyText, groups, search, selectedId, onSelect }: Props) {
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  const isSearching = query.trim() !== '';
  const results = isSearching ? search(query) : [];

  const toggle = (title: string) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(title)) next.delete(title);
      else next.add(title);
      return next;
    });

  const renderButtons = (items: PickItem[], id?: string, hidden?: boolean) => (
    <ul id={id} className="muscle-list" hidden={hidden}>
      {items.map((item) => (
        <li key={item.id}>
          <button type="button" aria-pressed={item.id === selectedId} onClick={() => onSelect(item.id)}>
            {item.name}
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <nav aria-label={label} className="muscle-nav">
      <input
        type="search"
        className="muscle-search"
        aria-label={searchLabel}
        placeholder={placeholder}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {isSearching ? (
        results.length > 0 ? (
          renderButtons(results)
        ) : (
          <p className="no-result">{typeof emptyText === 'function' ? emptyText(query) : emptyText}</p>
        )
      ) : (
        groups.map((group) => {
          const isOpen = expanded.has(group.title);
          return (
            <div key={group.title} role="group" aria-labelledby={`group-${group.title}`} className="region-group">
              <h2 className="region-title">
                <button
                  type="button"
                  id={`group-${group.title}`}
                  className="region-toggle"
                  aria-expanded={isOpen}
                  aria-controls={`group-list-${group.title}`}
                  onClick={() => toggle(group.title)}
                >
                  <span className="region-name">{group.title}</span>
                  <span className="region-count">{group.items.length}</span>
                </button>
              </h2>
              {renderButtons(group.items, `group-list-${group.title}`, !isOpen)}
            </div>
          );
        })
      )}
    </nav>
  );
}
