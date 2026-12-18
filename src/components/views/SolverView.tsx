import { useRef } from 'react';
import {
  findTopicMeta,
  VTU_MODULES,
  type FormValues,
  type TopicId,
} from '../../data/vtuData';
import { fmtEsc, type SolverBlock } from '../../engine/mathSolvers';
import type { ViewId } from '../../types';
import { SolverOutput } from '../SolverOutput';
import { TopicForm } from '../TopicForm';
import { TopicPicker } from '../TopicPicker';

const KEYPAD_KEYS: Array<{ label: string; ins: string }> = [
  { label: 'x²', ins: '²' },
  { label: 'x³', ins: '³' },
  { label: '^', ins: '^' },
  { label: 'sqrt()', ins: 'sqrt()' },
  { label: 'sin()', ins: 'sin()' },
  { label: 'cos()', ins: 'cos()' },
  { label: 'exp()', ins: 'exp()' },
  { label: 'log()', ins: 'log()' },
  { label: 'pi', ins: 'pi' },
  { label: 'theta', ins: 'theta' },
  { label: 'phi', ins: 'phi' },
  { label: '/', ins: '/' },
  { label: '*', ins: '*' },
];

interface SolverViewProps {
  activeModFilter: string | null;
  activeTopic: TopicId;
  formValues: FormValues;
  solverBlocks: SolverBlock[];
  hasSolvedOutput: boolean;
  emptyNote: string;
  onSelectModuleFilter: (modId: string | null) => void;
  onSelectTopic: (topicId: TopicId) => void;
  onFieldChange: (key: string, value: string) => void;
  onLoadExample: () => void;
  onSolve: () => void;
  onClearOutput: () => void;
  onNavigate: (view: ViewId) => void;
}

export function SolverView({
  activeModFilter,
  activeTopic,
  formValues,
  solverBlocks,
  hasSolvedOutput,
  emptyNote,
  onSelectModuleFilter,
  onSelectTopic,
  onFieldChange,
  onLoadExample,
  onSolve,
  onClearOutput,
  onNavigate,
}: SolverViewProps) {
  const formContainerRef = useRef<HTMLDivElement | null>(null);
  const activeInputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);

  const visibleModules = activeModFilter
    ? VTU_MODULES.filter((m) => m.id === activeModFilter)
    : VTU_MODULES;

  const meta = findTopicMeta(activeTopic);

  const handleKeypadInsert = (ins: string) => {
    const fallbackEl = formContainerRef.current?.querySelector('input, textarea') as
      | HTMLInputElement
      | HTMLTextAreaElement
      | null;
    const target =
      activeInputRef.current && document.body.contains(activeInputRef.current)
        ? activeInputRef.current
        : fallbackEl;

    if (!target) return;

    const start = target.selectionStart ?? target.value.length;
    const end = target.selectionEnd ?? target.value.length;
    const nextVal = target.value.slice(0, start) + ins + target.value.slice(end);
    const fieldKey = target.dataset.field;

    if (fieldKey) {
      onFieldChange(fieldKey, nextVal);
    }

    target.focus();
    const pos = ins.endsWith('()') ? start + ins.length - 1 : start + ins.length;
    requestAnimationFrame(() => {
      try {
        target.setSelectionRange(pos, pos);
      } catch {
        // ignore if element cannot set selection
      }
    });
  };

  return (
    <section id="solverView">
      <div className="page-header">
        <div>
          <h2>Equation Solver</h2>
          <p>VTU 1BMATS101 step-by-step symbolic, vector, and matrix computation</p>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button type="button" className="btn alt sm" onClick={() => onNavigate('formulaView')}>
            Formula Sheet
          </button>
        </div>
      </div>

      <div className="module-tabs no-print">
        <button
          type="button"
          className={`mod-tab${activeModFilter === null ? ' on' : ''}`}
          onClick={() => onSelectModuleFilter(null)}
        >
          All Modules
        </button>
        {VTU_MODULES.map((mod, idx) => {
          const shortTitle = mod.name.split(':')[1].trim().split('(')[0].trim();
          return (
            <button
              type="button"
              key={mod.id}
              className={`mod-tab${activeModFilter === mod.id ? ' on' : ''}`}
              onClick={() => onSelectModuleFilter(mod.id)}
            >
              Mod {idx + 1}: {shortTitle}
            </button>
          );
        })}
      </div>

      <div className="solver-workspace">
        <div className="workspace-pane" id="calcInputCard">
          <div className="pane-header">
            <h3>Problem Input</h3>
            <button
              type="button"
              className="btn alt sm"
              title="Load a VTU exam example"
              onClick={onLoadExample}
            >
              Load VTU Example
            </button>
          </div>

          <div className="topic-bar">
            <div className="topic-wrap">
              <label htmlFor="topicSelect" style={{ marginTop: 0 }}>
                Topic (1BMATS101)
              </label>
              <TopicPicker
                modules={visibleModules}
                activeTopic={activeTopic}
                onSelectTopic={onSelectTopic}
              />
            </div>
          </div>

          {meta && (
            <div className="tp-active-hint" dangerouslySetInnerHTML={{ __html: fmtEsc(meta.topic.short) }} />
          )}

          <div ref={formContainerRef} style={{ marginTop: '10px' }}>
            <TopicForm
              topicId={activeTopic}
              values={formValues}
              onChange={onFieldChange}
              onFocusInput={(el) => {
                activeInputRef.current = el;
              }}
            />
          </div>

          <div className="keypad no-print" title="Tap to insert into the active input">
            {KEYPAD_KEYS.map((k) => (
              <button
                type="button"
                className="kp"
                key={k.label}
                onClick={() => handleKeypadInsert(k.ins)}
              >
                {k.label}
              </button>
            ))}
          </div>

          <div className="actions-row no-print">
            <button type="button" className="btn" onClick={onSolve}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
              Solve with VTU Steps
            </button>
            <button type="button" className="btn alt" onClick={onClearOutput}>
              Clear
            </button>
            {hasSolvedOutput && (
              <button type="button" className="btn alt" onClick={() => window.print()}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="6 9 6 2 18 2 18 9" />
                  <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                  <rect x="6" y="14" width="12" height="8" />
                </svg>
                Print / Save PDF
              </button>
            )}
          </div>
        </div>

        <div className="workspace-pane" id="solverOutputWrap">
          <div className="pane-header">
            <h3>Solution &amp; Step-by-Step Working</h3>
          </div>
          <SolverOutput blocks={solverBlocks} emptyMessage={emptyNote} />
        </div>
      </div>
    </section>
  );
}
