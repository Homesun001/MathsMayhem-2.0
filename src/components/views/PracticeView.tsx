import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Eye,
  EyeOff,
  ListChecks,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  DIFFICULTY_LABELS,
  getResolvedPracticeQuestions,
  type Difficulty,
  type ResolvedPracticeQuestion,
} from '../../data/practiceData';
import { buildMergedTopicValues, VTU_MODULES, type FormValues, type TopicId } from '../../data/vtuData';
import type { ViewId } from '../../types';
import { MathKatex } from '../MathKatex';

const PRACTICE_PROGRESS_KEY = 'mathsMayhem_practiceCompleted_v1';

interface PracticeViewProps {
  onOpenProblemInSolver: (topicId: TopicId, vals: FormValues) => void;
  onNavigate: (view: ViewId) => void;
}

function readCompletedIds(): string[] {
  try {
    const raw = localStorage.getItem(PRACTICE_PROGRESS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function PracticeView({ onOpenProblemInSolver, onNavigate }: PracticeViewProps) {
  const allQuestions = useMemo(() => getResolvedPracticeQuestions(), []);

  const [modFilter, setModFilter] = useState<string>('all');
  const [topicFilter, setTopicFilter] = useState<TopicId | 'all'>('all');
  const [diffFilter, setDiffFilter] = useState<Difficulty | 'all'>('all');
  const [query, setQuery] = useState('');

  const [activeQuestionId, setActiveQuestionId] = useState<string>(
    () => allQuestions[0]?.id ?? ''
  );
  const [showAnswer, setShowAnswer] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [completedIds, setCompletedIds] = useState<string[]>(readCompletedIds);

  const workspaceRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(PRACTICE_PROGRESS_KEY, JSON.stringify(completedIds));
    } catch {
      // ignore storage errors
    }
  }, [completedIds]);

  const completedSet = useMemo(() => new Set(completedIds), [completedIds]);

  const availableTopics = useMemo(() => {
    const mods =
      modFilter === 'all'
        ? VTU_MODULES
        : VTU_MODULES.filter((m) => m.id === modFilter);
    return mods.flatMap((m) => m.topics);
  }, [modFilter]);

  const filteredQuestions = useMemo<ResolvedPracticeQuestion[]>(() => {
    const q = query.trim().toLowerCase();
    return allQuestions.filter((item) => {
      if (modFilter !== 'all' && item.module.id !== modFilter) return false;
      if (topicFilter !== 'all' && item.topicId !== topicFilter) return false;
      if (diffFilter !== 'all' && item.difficulty !== diffFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.prompt.toLowerCase().includes(q) ||
        item.topic.title.toLowerCase().includes(q) ||
        item.module.name.toLowerCase().includes(q) ||
        item.finalAnswerText.toLowerCase().includes(q)
      );
    });
  }, [allQuestions, modFilter, topicFilter, diffFilter, query]);

  const activeIndex = useMemo(() => {
    if (!filteredQuestions.length) return -1;
    const idx = filteredQuestions.findIndex((x) => x.id === activeQuestionId);
    return idx >= 0 ? idx : 0;
  }, [filteredQuestions, activeQuestionId]);

  const activeQuestion = activeIndex >= 0 ? filteredQuestions[activeIndex] : null;

  const filteredCompletedCount = useMemo(
    () => filteredQuestions.filter((q) => completedSet.has(q.id)).length,
    [filteredQuestions, completedSet]
  );

  const overallPct = allQuestions.length
    ? Math.round((completedIds.length / allQuestions.length) * 100)
    : 0;

  const selectQuestion = (id: string) => {
    setActiveQuestionId(id);
    setShowAnswer(false);
    setShowSolution(false);
  };

  const handleModuleChange = (nextMod: string) => {
    setModFilter(nextMod);
    setTopicFilter('all');
    setShowAnswer(false);
    setShowSolution(false);
  };

  const handleStartPractice = () => {
    if (!filteredQuestions.length) return;
    const firstPending =
      filteredQuestions.find((q) => !completedSet.has(q.id)) ?? filteredQuestions[0];
    selectQuestion(firstPending.id);
    workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handlePrev = () => {
    if (!filteredQuestions.length || activeIndex <= 0) return;
    selectQuestion(filteredQuestions[activeIndex - 1].id);
  };

  const handleNext = () => {
    if (!filteredQuestions.length || activeIndex >= filteredQuestions.length - 1) return;
    selectQuestion(filteredQuestions[activeIndex + 1].id);
  };

  const markCompleted = (id: string) => {
    setCompletedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const toggleCompleted = (id: string) => {
    setCompletedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleToggleAnswer = () => {
    setShowAnswer((prev) => !prev);
  };

  const handleToggleSolution = () => {
    setShowSolution((prev) => {
      const next = !prev;
      if (next && activeQuestion) {
        markCompleted(activeQuestion.id);
      }
      return next;
    });
  };

  const handleResetPractice = () => {
    setCompletedIds([]);
    setModFilter('all');
    setTopicFilter('all');
    setDiffFilter('all');
    setQuery('');
    setShowAnswer(false);
    setShowSolution(false);
    if (allQuestions[0]) {
      setActiveQuestionId(allQuestions[0].id);
    }
  };

  return (
    <section id="practiceView" className="pr-root">
      <div className="page-header">
        <div>
          <div className="fr-eyebrow">VTU 1BMATS101 · 5 MODULES · {allQuestions.length} PROBLEMS</div>
          <h2>Practice Centre</h2>
          <p>
            Structured Easy, Medium, and Difficult exam problems across all 17 VTU 1BMATS101 topics
            with KaTeX step-by-step solutions.
          </p>
        </div>
        <div className="fr-header-actions">
          <button type="button" className="btn" onClick={handleStartPractice}>
            <Play size={15} />
            Start Practice
          </button>
          <button type="button" className="btn alt sm" onClick={handleResetPractice}>
            <RotateCcw size={14} />
            Reset Practice
          </button>
          <button type="button" className="btn alt sm" onClick={() => onNavigate('formulaView')}>
            Formula Sheet
          </button>
        </div>
      </div>

      {/* Progress Strip */}
      <div className="pr-progress-card">
        <div className="pr-progress-top">
          <div className="pr-progress-title">
            <ListChecks size={18} className="fr-gold-icon" />
            <div>
              <strong>Practice Progress</strong>
              <span>
                {completedIds.length} of {allQuestions.length} total questions completed (
                {overallPct}%) · Current filter: {filteredCompletedCount} /{' '}
                {filteredQuestions.length}
              </span>
            </div>
          </div>
          <span className="pr-pct-badge">{overallPct}%</span>
        </div>
        <div className="pr-progress-track" aria-label="Overall practice completion">
          <div className="pr-progress-fill" style={{ width: `${overallPct}%` }} />
        </div>
      </div>

      {/* Module Tabs & Filters */}
      <div className="pr-filters-card">
        <div className="module-tabs fr-mod-tabs">
          <button
            type="button"
            className={`mod-tab${modFilter === 'all' ? ' on' : ''}`}
            onClick={() => handleModuleChange('all')}
          >
            All 5 Modules
          </button>
          {VTU_MODULES.map((mod, idx) => {
            const shortTitle = mod.name.split(':')[1].trim().split('(')[0].trim();
            return (
              <button
                type="button"
                key={mod.id}
                className={`mod-tab${modFilter === mod.id ? ' on' : ''}`}
                onClick={() => handleModuleChange(mod.id)}
              >
                Mod {idx + 1}: {shortTitle}
              </button>
            );
          })}
        </div>

        <div className="pr-filter-row">
          <div className="pr-filter-field">
            <label htmlFor="practiceTopicSelect">Topic</label>
            <select
              id="practiceTopicSelect"
              value={topicFilter}
              onChange={(e) => {
                setTopicFilter(e.target.value as TopicId | 'all');
                setShowAnswer(false);
                setShowSolution(false);
              }}
            >
              <option value="all">All Topics ({availableTopics.length})</option>
              {availableTopics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>

          <div className="pr-filter-field pr-diff-field">
            <label>Difficulty</label>
            <div className="pr-diff-pills" role="group" aria-label="Filter by difficulty">
              {(['all', 'easy', 'medium', 'difficult'] as const).map((d) => (
                <button
                  type="button"
                  key={d}
                  className={`pr-diff-pill${diffFilter === d ? ' active' : ''}`}
                  onClick={() => {
                    setDiffFilter(d);
                    setShowAnswer(false);
                    setShowSolution(false);
                  }}
                >
                  {d === 'all' ? 'All' : DIFFICULTY_LABELS[d]}
                </button>
              ))}
            </div>
          </div>

          <div className="pr-filter-field pr-search-field">
            <label htmlFor="practiceSearch">Search Questions</label>
            <div className="fr-search-wrap">
              <Search size={15} className="fr-search-ico" />
              <input
                id="practiceSearch"
                type="text"
                className="fr-search-input"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search keyword, topic, or equation..."
              />
              {query && (
                <button
                  type="button"
                  className="fr-clear-x"
                  aria-label="Clear question search"
                  onClick={() => setQuery('')}
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="practice-grid">
        <div className="workspace-pane pr-list-pane">
          <div className="pane-header">
            <h3>Questions ({filteredQuestions.length})</h3>
          </div>

          {!filteredQuestions.length ? (
            <div className="fb-note" style={{ padding: '16px 4px' }}>
              No practice questions match your current filters.
            </div>
          ) : (
            <div className="pr-q-list">
              {filteredQuestions.map((item, idx) => {
                const isOn = activeQuestion?.id === item.id;
                const isDone = completedSet.has(item.id);
                return (
                  <button
                    type="button"
                    key={item.id}
                    className={`practice-q-item pr-q-card${isOn ? ' on' : ''}${
                      isDone ? ' done' : ''
                    }`}
                    onClick={() => selectQuestion(item.id)}
                  >
                    <div className="pr-q-top">
                      <span className="pr-q-num">
                        Q{idx + 1} · Mod {item.moduleNumber}
                      </span>
                      <span className={`pr-diff-badge pr-diff-${item.difficulty}`}>
                        {DIFFICULTY_LABELS[item.difficulty]}
                      </span>
                    </div>
                    <strong>{item.title}</strong>
                    <div className="pr-q-foot">
                      <small>{item.topic.title}</small>
                      {isDone && (
                        <span className="pr-done-chip">
                          <CheckCircle2 size={13} /> Done
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="workspace-pane pr-work-pane" ref={workspaceRef}>
          {!activeQuestion ? (
            <div className="fb-note">Select a question or reset filters to begin practicing.</div>
          ) : (
            <>
              <div className="pane-header">
                <div className="pr-work-meta">
                  <span className="fr-cat-badge">
                    Module {activeQuestion.moduleNumber} · Question {activeIndex + 1} of{' '}
                    {filteredQuestions.length}
                  </span>
                  <span className={`pr-diff-badge pr-diff-${activeQuestion.difficulty}`}>
                    {DIFFICULTY_LABELS[activeQuestion.difficulty]}
                  </span>
                </div>

                <div className="pr-nav-btns">
                  <button
                    type="button"
                    className="btn alt sm"
                    disabled={activeIndex <= 0}
                    onClick={handlePrev}
                  >
                    <ChevronLeft size={14} />
                    Previous Question
                  </button>
                  <button
                    type="button"
                    className="btn alt sm"
                    disabled={activeIndex >= filteredQuestions.length - 1}
                    onClick={handleNext}
                  >
                    Next Question
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>

              <div className="pr-question-box">
                <div className="pr-topic-label">{activeQuestion.topic.title}</div>
                <h3 className="pr-q-heading">{activeQuestion.title}</h3>
                <p className="pr-q-prompt">{activeQuestion.prompt}</p>
                <div className="fr-math-box pr-q-math">
                  <MathKatex latex={activeQuestion.promptLatex} displayMode />
                </div>
              </div>

              <div className="actions-row" style={{ marginTop: '14px' }}>
                <button type="button" className="btn" onClick={handleToggleSolution}>
                  {showSolution ? <EyeOff size={15} /> : <Sparkles size={15} />}
                  {showSolution ? 'Hide Step-by-Step Solution' : 'Show Step-by-Step Solution'}
                </button>
                <button type="button" className="btn alt" onClick={handleToggleAnswer}>
                  <Eye size={15} />
                  {showAnswer ? 'Hide Answer' : 'Show Answer'}
                </button>
                <button
                  type="button"
                  className={`btn alt${completedSet.has(activeQuestion.id) ? ' pr-btn-done' : ''}`}
                  onClick={() => toggleCompleted(activeQuestion.id)}
                >
                  {completedSet.has(activeQuestion.id) ? (
                    <CheckCircle2 size={15} />
                  ) : (
                    <Circle size={15} />
                  )}
                  {completedSet.has(activeQuestion.id) ? 'Completed' : 'Mark Completed'}
                </button>
                {activeQuestion.solverValues && (
                  <button
                    type="button"
                    className="btn alt"
                    onClick={() =>
                      onOpenProblemInSolver(
                        activeQuestion.topicId,
                        buildMergedTopicValues(
                          activeQuestion.topicId,
                          activeQuestion.solverValues
                        )
                      )
                    }
                  >
                    Open in Equation Solver
                  </button>
                )}
              </div>

              {showAnswer && !showSolution && (
                <div className="ans pr-answer-box" style={{ marginTop: '16px' }}>
                  <div className="pr-sol-label">Final Answer</div>
                  <div className="pr-sol-math">
                    <MathKatex latex={activeQuestion.finalAnswerLatex} displayMode />
                  </div>
                </div>
              )}

              {showSolution && (
                <div className="pr-solution-stack">
                  <div className="step">
                    <h3>1. Given Information</h3>
                    <div className="fb-note" style={{ margin: 0, color: 'var(--text)' }}>
                      {activeQuestion.given}
                    </div>
                  </div>

                  <div className="formula-box">
                    <div className="fb-title">2. Formula Used</div>
                    <div className="pr-sol-math">
                      <MathKatex latex={activeQuestion.formulaLatex} displayMode />
                    </div>
                  </div>

                  <div className="step">
                    <h3>3. Step-by-Step Calculation</h3>
                    <ol className="pr-steps-ol">
                      {activeQuestion.steps.map((st, idx) => (
                        <li key={idx}>{st}</li>
                      ))}
                    </ol>
                  </div>

                  <div className="ans">
                    <div className="pr-sol-label">4. Final Answer</div>
                    <div className="pr-sol-math">
                      <MathKatex latex={activeQuestion.finalAnswerLatex} displayMode />
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
