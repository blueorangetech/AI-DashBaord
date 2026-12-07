import { useEffect, useId, useRef, useState } from 'react';

export function SingleSelect({ value, onChange, options, label, compact = false }) {
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const listId = useId();
  const selected = options.find(o => o.id === value) || options[0];

  useEffect(() => {
    if (!open) return;
    const onOutside = event => {
      if (!root.current?.contains(event.target)) setOpen(false);
    };
    const onEsc = event => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('pointerdown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  return (
    <div className={`cr-select-box${compact ? ' compact' : ''}`} ref={root}>
      <button
        type="button"
        className={`cr-select-trigger${open ? ' open' : ''}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`${label}: ${selected?.label || selected?.name}`}
        onClick={() => setOpen(v => !v)}
      >
        <span className="cr-select-text">{selected?.label || selected?.name}</span>
        <span className="material-symbols-outlined cr-chevron" aria-hidden="true">expand_more</span>
      </button>
      {open && (
        <div id={listId} role="listbox" aria-label={label} className="cr-select-menu">
          {options.map(option => {
            const active = option.id === value;
            return (
              <button
                key={option.id}
                type="button"
                role="option"
                aria-selected={active}
                className={active ? 'active' : ''}
                onClick={() => {
                  onChange(option.id);
                  setOpen(false);
                }}
              >
                <span>{option.label || option.name}</span>
                {active && <span className="cr-check">✓</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function MultiSelectFilter({ label, options, selected, onChange }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const root = useRef(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    const onOutside = event => {
      if (!root.current?.contains(event.target)) setOpen(false);
    };
    const onEsc = event => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('pointerdown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  const filteredOptions = query.trim()
    ? options.filter(opt => opt.toLowerCase().includes(query.trim().toLowerCase()))
    : options;

  const toggleItem = item => {
    if (selected.includes(item)) {
      onChange(selected.filter(v => v !== item));
    } else {
      onChange([...selected, item]);
    }
  };

  const summaryText =
    selected.length === 0
      ? '전체'
      : selected.length === 1
        ? selected[0]
        : `${selected[0]} 외 ${selected.length - 1}`;

  return (
    <div className="cr-multi-filter" ref={root}>
      <button
        type="button"
        className={`cr-multi-trigger${open ? ' open' : ''}${selected.length > 0 ? ' has-value' : ''}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen(v => !v)}
      >
        <span className="cr-multi-key">{label}</span>
        <span className="cr-multi-val">{summaryText}</span>
        {selected.length > 0 && <span className="cr-multi-badge">{selected.length}</span>}
        <span className="material-symbols-outlined cr-chevron" aria-hidden="true">expand_more</span>
      </button>

      {open && (
        <div id={listId} className="cr-multi-dropdown" role="dialog" aria-label={`${label} 다중 선택`}>
          {options.length > 5 && (
            <div className="cr-multi-search">
              <span className="material-symbols-outlined" aria-hidden="true">search</span>
              <input
                type="text"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder={`${label} 검색`}
              />
            </div>
          )}
          <div className="cr-multi-actions">
            <button type="button" onClick={() => onChange([])}>전체(초기화)</button>
            <button type="button" onClick={() => onChange([...filteredOptions])}>현재 목록 선택</button>
          </div>
          <div className="cr-multi-list" role="listbox" aria-multiselectable="true">
            {filteredOptions.map(item => {
              const checked = selected.includes(item);
              return (
                <label key={item} className={`cr-multi-option${checked ? ' checked' : ''}`}>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleItem(item)}
                  />
                  <span>{item}</span>
                </label>
              );
            })}
            {!filteredOptions.length && <p className="cr-multi-empty">검색 결과가 없습니다.</p>}
          </div>
        </div>
      )}
    </div>
  );
}
