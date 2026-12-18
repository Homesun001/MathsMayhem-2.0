import { useEffect, useMemo, useRef, useState } from 'react';
import {
  findTopicMeta,
  type ModuleInfo,
  type TopicId,
  type TopicMeta,
} from '../data/vtuData';
import { fmtEsc } from '../engine/mathSolvers';

interface TopicPickerProps {
  modules: ModuleInfo[];
  activeTopic: TopicId;
  onSelectTopic: (topicId: TopicId) => void;
}

const TOPIC_GLYPHS: Record<TopicId, string> = {
  partial: '∂u',
  jacobian: 'J',
  taylor: 'Σ',
  maxima: 'f″',
  grad: '∇φ',
  divcurl: '∇×F',
  polar: 'r(θ)',
  curvilinear: 'hᵢ',
  echelon: 'REF',
  linsys: 'AX=B',
  eigen: 'λv',
  subspace: 'W⊆V',
  linind: 'cᵢvᵢ',
  basis: '[v]B',
  gram: '⟨u,v⟩',
  lintrans: 'T(v)',
  ranknullity: 'ρ+ν',
};

export function TopicPicker({ modules, activeTopic, onSelectTopic }: TopicPickerProps) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState('');
  const [panelModFilter, setPanelModFilter] = useState<string | null>(null);
  const [kbIdx, setKbIdx] = useState(-1);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const currentMeta = findTopicMeta(activeTopic);

  // Reset panel-level module filter if parent modules prop narrows to 1 module
  useEffect(() => {
    if (modules.length <= 1 && panelModFilter !== null) {
      setPanelModFilter(null);
    }
  }, [modules.length, panelModFilter]);

  const filteredModules = useMemo(() => {
    const q = filter.trim().toLowerCase();
    const scoped = panelModFilter
      ? modules.filter((m) => m.id === panelModFilter)
      : modules;

    if (!q) return scoped;
    return scoped
      .map((m) => ({
        ...m,
        topics: m.topics.filter(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            t.short.toLowerCase().includes(q) ||
            t.formula.toLowerCase().includes(q) ||
            m.name.toLowerCase().includes(q)
        ),
      }))
      .filter((m) => m.topics.length > 0);
  }, [modules, panelModFilter, filter]);

  const flatTopics = useMemo<TopicMeta[]>(
    () => filteredModules.flatMap((m) => m.topics),
    [filteredModules]
  );

  // Close on outside click or Escape
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const openPanel = () => {
    setFilter('');
    setKbIdx(-1);
    setOpen(true);
    requestAnimationFrame(() => {
      searchRef.current?.focus();
    });
  };

  const handleToggle = () => {
    if (open) {
      setOpen(false);
    } else {
      openPanel();
    }
  };

  const handleSelect = (topicId: TopicId) => {
    onSelectTopic(topicId);
    setOpen(false);
    setFilter('');
    setKbIdx(-1);
    requestAnimationFrame(() => {
      triggerRef.current?.focus();
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openPanel();
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!flatTopics.length) return;
      const next = kbIdx < flatTopics.length - 1 ? kbIdx + 1 : 0;
      setKbIdx(next);
      optionRefs.current[next]?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!flatTopics.length) return;
      const next = kbIdx > 0 ? kbIdx - 1 : flatTopics.length - 1;
      setKbIdx(next);
      optionRefs.current[next]?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Home') {
      if (!flatTopics.length) return;
      e.preventDefault();
      setKbIdx(0);
      optionRefs.current[0]?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'End') {
      if (!flatTopics.length) return;
      e.preventDefault();
      const last = flatTopics.length - 1;
      setKbIdx(last);
      optionRefs.current[last]?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      const target = kbIdx >= 0 ? flatTopics[kbIdx] : flatTopics[0];
      if (target) {
        e.preventDefault();
        handleSelect(target.id);
      }
    }
  };

  const modNum = currentMeta ? currentMeta.mod.id.replace('m', 'Mod ') : 'Mod';
  const activeGlyph = currentMeta ? TOPIC_GLYPHS[currentMeta.topic.id] : 'fx';
  const activeOptionId =
    kbIdx >= 0 && flatTopics[kbIdx] ? `tp-opt-${flatTopics[kbIdx].id}` : undefined;

  let runningFlatIdx = 0;

  return (
    <div className="tp-root" ref={rootRef} onKeyDown={handleKeyDown}>
      <button
        ref={triggerRef}
        type="button"
        id="topicSelect"
        className={`tp-trigger${open ? ' open' : ''}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls="tp-topic-panel"
        onClick={handleToggle}
      >
        <span className="tp-trigger-glyph" aria-hidden="true">
          {activeGlyph}
        </span>

        <span className="tp-trigger-body">
          <span className="tp-trigger-meta">
            <span className="tp-mod-badge">{modNum}</span>
            {currentMeta && (
              <span className="tp-trigger-modname">
                {currentMeta.mod.name.split(':')[1]?.trim() ?? currentMeta.mod.name}
              </span>
            )}
          </span>
          <span className="tp-trigger-title">
            {currentMeta ? currentMeta.topic.title : 'Select a topic'}
          </span>
        </span>

        <span className="tp-trigger-action">
          <span className="tp-change-pill">{open ? 'Close' : 'Switch'}</span>
          <span className={`tp-chevron-box${open ? ' open' : ''}`} aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </span>
        </span>
      </button>

      <div
        id="tp-topic-panel"
        className={`tp-menu${open ? ' open' : ''}`}
        role="listbox"
        aria-label="1BMATS101 Topics"
        aria-hidden={!open}
        aria-activedescendant={activeOptionId}
      >
        <div className="tp-panel-head">
          <div className="tp-search-bar">
            <svg
              className="tp-search-icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              ref={searchRef}
              type="text"
              className="tp-search-input"
              placeholder="Search topics, formulas, or modules..."
              tabIndex={open ? 0 : -1}
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value);
                setKbIdx(-1);
              }}
            />
            {filter ? (
              <button
                type="button"
                className="tp-clear-btn"
                aria-label="Clear filter"
                tabIndex={open ? 0 : -1}
                onClick={() => {
                  setFilter('');
                  setKbIdx(-1);
                  searchRef.current?.focus();
                }}
              >
                Clear
              </button>
            ) : (
              <span className="tp-total-badge">
                {flatTopics.length} {flatTopics.length === 1 ? 'topic' : 'topics'}
              </span>
            )}
          </div>

          {modules.length > 1 && (
            <div className="tp-mod-pills" role="group" aria-label="Filter by VTU module">
              <button
                type="button"
                tabIndex={open ? 0 : -1}
                className={`tp-mod-pill${panelModFilter === null ? ' active' : ''}`}
                onClick={() => {
                  setPanelModFilter(null);
                  setKbIdx(-1);
                }}
              >
                All ({modules.reduce((acc, m) => acc + m.topics.length, 0)})
              </button>
              {modules.map((m, idx) => {
                const isOn = panelModFilter === m.id;
                return (
                  <button
                    type="button"
                    key={m.id}
                    tabIndex={open ? 0 : -1}
                    title={m.name}
                    className={`tp-mod-pill${isOn ? ' active' : ''}`}
                    onClick={() => {
                      setPanelModFilter(isOn ? null : m.id);
                      setKbIdx(-1);
                    }}
                  >
                    Mod {idx + 1}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="tp-list">
          {!filteredModules.length ? (
            <div className="tp-empty">
              <div className="tp-empty-title">No matching topics</div>
              <div className="tp-empty-sub">
                No topics match &ldquo;{filter}&rdquo;. Try searching by keyword like
                &ldquo;eigen&rdquo;, &ldquo;jacobian&rdquo;, or &ldquo;gram&rdquo;.
              </div>
              <button
                type="button"
                className="tp-empty-reset"
                tabIndex={open ? 0 : -1}
                onClick={() => {
                  setFilter('');
                  setPanelModFilter(null);
                  setKbIdx(-1);
                  searchRef.current?.focus();
                }}
              >
                Reset filters
              </button>
            </div>
          ) : (
            filteredModules.map((mod) => {
              const modShort = mod.id.replace('m', 'Mod ');
              return (
                <div className="tp-group" key={mod.id}>
                  <div className="tp-group-header">
                    <span className="tp-group-pill">{modShort}</span>
                    <span className="tp-group-label">
                      {mod.name.split(':')[1]?.trim() ?? mod.name}
                    </span>
                    <span className="tp-group-count">{mod.topics.length}</span>
                  </div>

                  <div className="tp-grid">
                    {mod.topics.map((t) => {
                      const thisIdx = runningFlatIdx++;
                      const isSelected = t.id === activeTopic;
                      const isKbActive = thisIdx === kbIdx;
                      const glyph = TOPIC_GLYPHS[t.id] ?? 'fx';

                      return (
                        <button
                          type="button"
                          id={`tp-opt-${t.id}`}
                          key={t.id}
                          ref={(el) => {
                            optionRefs.current[thisIdx] = el;
                          }}
                          tabIndex={open ? 0 : -1}
                          role="option"
                          aria-selected={isSelected}
                          className={`tp-option${isSelected ? ' selected' : ''}${
                            isKbActive ? ' kb-active' : ''
                          }`}
                          onClick={() => handleSelect(t.id)}
                        >
                          <span className="tp-option-glyph" aria-hidden="true">
                            {glyph}
                          </span>

                          <span className="tp-option-text">
                            <span className="tp-option-title-row">
                              <span className="tp-option-title">{t.title}</span>
                              {isSelected && (
                                <span className="tp-active-tag">Active</span>
                              )}
                            </span>
                            <span
                              className="tp-option-short"
                              dangerouslySetInnerHTML={{ __html: fmtEsc(t.short) }}
                            />
                          </span>

                          <span className="tp-option-indicator" aria-hidden="true">
                            {isSelected ? (
                              <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <polyline points="20 6 9 17 4 12" />
                              </svg>
                            ) : (
                              <svg
                                className="tp-option-arrow"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <polyline points="9 18 15 12 9 6" />
                              </svg>
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="tp-footer" aria-hidden="true">
          <span>
            <kbd>↑</kbd> <kbd>↓</kbd> navigate
          </span>
          <span>
            <kbd>Enter</kbd> select
          </span>
          <span>
            <kbd>Esc</kbd> close
          </span>
        </div>
      </div>
    </div>
  );
}
