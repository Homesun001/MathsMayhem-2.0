import { useEffect, useMemo, useRef, useState } from 'react';
import {
  buildMergedTopicValues,
  findTopicMeta,
  LOGO_SYMBOL_URL,
  TOPIC_EXAMPLES,
  VTU_MODULES,
  type FormValues,
  type TopicId,
} from './data/vtuData';
import { runSolver, type SolverBlock } from './engine/mathSolvers';
import { FormulaView } from './components/views/FormulaView';
import { HistoryView } from './components/views/HistoryView';
import { HomeView } from './components/views/HomeView';
import { PracticeView } from './components/views/PracticeView';
import { SettingsView } from './components/views/SettingsView';
import { SolverView } from './components/views/SolverView';
import { SyllabusView } from './components/views/SyllabusView';
import type { BeforeInstallPromptEvent, HistoryItem, ViewId } from './types';

const HIST_KEY = 'mathsMayhemVTU_history_v1';
const THEME_KEY = 'mathsMayhem_theme';

const VIEW_TITLES: Record<ViewId, string> = {
  homeView: 'Home',
  syllabusView: 'Syllabus',
  solverView: 'Equation Solver',
  practiceView: 'Practice',
  formulaView: 'Formula Sheet',
  historyView: 'History',
  settingsView: 'Settings',
};

function readInitialTheme(): 'light' | 'dark' {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === 'dark') return 'dark';
    if (stored === 'light') return 'light';
  } catch {
    // ignore storage errors
  }
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

function readInitialHistory(): HistoryItem[] {
  try {
    const raw = localStorage.getItem(HIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<ViewId>('homeView');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [symbolImgFailed, setSymbolImgFailed] = useState(false);

  const [theme, setTheme] = useState<'light' | 'dark'>(readInitialTheme);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  const [history, setHistory] = useState<HistoryItem[]>(readInitialHistory);

  // Solver workspace state
  const [activeModFilter, setActiveModFilter] = useState<string | null>(null);
  const [activeTopic, setActiveTopic] = useState<TopicId>('echelon');
  const [formValues, setFormValues] = useState<FormValues>(() =>
    buildMergedTopicValues('echelon')
  );
  const [exampleIdx, setExampleIdx] = useState(0);
  const [solverBlocks, setSolverBlocks] = useState<SolverBlock[]>(
    () => runSolver('echelon', buildMergedTopicValues('echelon')).blocks
  );
  const [hasSolvedOutput, setHasSolvedOutput] = useState(
    () => runSolver('echelon', buildMergedTopicValues('echelon')).ok
  );
  const [solverEmptyNote, setSolverEmptyNote] = useState(
    'Select a topic and click Solve with VTU Steps to view the derivation and final answer.'
  );

  // Topbar search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const searchWrapRef = useRef<HTMLDivElement | null>(null);

  // Sync theme to <html> data-theme, .dark class, and localStorage
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  // Network online/offline listeners + beforeinstallprompt
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    };
  }, []);

  // Close search dropdown on outside click
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, []);

  const searchHits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const matches: Array<{ title: string; sub: string; topicId: TopicId }> = [];
    VTU_MODULES.forEach((m) => {
      m.topics.forEach((t) => {
        if (t.title.toLowerCase().includes(q) || t.short.toLowerCase().includes(q)) {
          matches.push({ title: t.title, sub: m.name, topicId: t.id });
        }
      });
    });
    return matches.slice(0, 8);
  }, [searchQuery]);

  const navigate = (view: ViewId) => {
    setActiveView(view);
    setSidebarOpen(false);
  };

  const pushHistory = (topicId: TopicId, vals: FormValues) => {
    const meta = findTopicMeta(topicId);
    const summary = Object.values(vals)
      .filter((v) => v && String(v).trim())
      .slice(0, 2)
      .join(' · ')
      .slice(0, 90);
    const entry: HistoryItem = {
      id: Date.now(),
      topicId,
      title: meta ? meta.topic.title : topicId,
      vals: { ...vals },
      summary,
      time: new Date().toLocaleString(),
    };
    setHistory((prev) => {
      const next = [entry, ...prev].slice(0, 25);
      try {
        localStorage.setItem(HIST_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const clearHistory = () => {
    try {
      localStorage.removeItem(HIST_KEY);
    } catch {
      // ignore storage errors
    }
    setHistory([]);
  };

  const solveNow = (topicId: TopicId, vals: FormValues, recordHistory = true) => {
    const { blocks, ok } = runSolver(topicId, vals);
    setSolverBlocks(blocks);
    setHasSolvedOutput(ok);
    if (ok && recordHistory) {
      pushHistory(topicId, vals);
    }
  };

  const handleSelectModuleFilter = (modId: string | null) => {
    setActiveModFilter(modId);
    const list = modId ? VTU_MODULES.filter((m) => m.id === modId) : VTU_MODULES;
    const firstTopic = list[0]?.topics[0]?.id;
    if (firstTopic) {
      setActiveTopic(firstTopic);
      setExampleIdx(0);
      setFormValues(buildMergedTopicValues(firstTopic));
      setSolverBlocks([]);
      setHasSolvedOutput(false);
      setSolverEmptyNote(
        'Select a topic and click Solve with VTU Steps to view the derivation and final answer.'
      );
    }
  };

  const handleSelectTopic = (topicId: TopicId) => {
    setActiveTopic(topicId);
    setExampleIdx(0);
    setFormValues(buildMergedTopicValues(topicId));
    setSolverBlocks([]);
    setHasSolvedOutput(false);
    setSolverEmptyNote('Click Solve with VTU Steps to compute the step-by-step solution.');
  };

  const handleFieldChange = (key: string, value: string) => {
    setFormValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleLoadExample = () => {
    const exs = TOPIC_EXAMPLES[activeTopic] || [];
    if (!exs.length) return;
    const ex = exs[exampleIdx % exs.length];
    setExampleIdx((i) => i + 1);
    setFormValues(buildMergedTopicValues(activeTopic, ex));
  };

  const handleClearOutput = () => {
    setSolverBlocks([]);
    setHasSolvedOutput(false);
    setSolverEmptyNote('Output cleared. Enter parameters and click Solve with VTU Steps.');
  };

  const handleOpenTopicInSolver = (topicId: TopicId, customVals?: FormValues, autoSolve = false) => {
    const nextVals = buildMergedTopicValues(topicId, customVals);
    setActiveModFilter(null);
    setActiveTopic(topicId);
    setExampleIdx(0);
    setFormValues(nextVals);
    setActiveView('solverView');
    setSidebarOpen(false);
    if (autoSolve) {
      solveNow(topicId, nextVals, true);
    } else {
      setSolverBlocks([]);
      setHasSolvedOutput(false);
      setSolverEmptyNote('Click Solve with VTU Steps to compute the step-by-step solution.');
    }
  };

  const handleLoadHistoryItem = (item: HistoryItem) => {
    handleOpenTopicInSolver(item.topicId, item.vals, true);
  };

  const handleTriggerInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const isNavActive = (view: ViewId) => activeView === view;

  return (
    <div className="app-root">
      <div
        id="sidebarBackdrop"
        className={`sidebar-backdrop${sidebarOpen ? ' open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside
        id="sidebar"
        className={`sidebar${sidebarOpen ? ' open' : ''}`}
        aria-label="Primary Navigation"
      >
        <div className="brand-block">
          <div className="brand-symbol-wrap">
            {!symbolImgFailed ? (
              <img
                src={LOGO_SYMBOL_URL}
                alt="Maths Mayhem 2.0 Symbol"
                onError={() => setSymbolImgFailed(true)}
              />
            ) : (
              <svg width="28" height="28" viewBox="0 0 32 32" fill="none" aria-label="Maths Mayhem 2.0 Symbol">
                <text x="16" y="23" textAnchor="middle" fill="#102B49" fontSize="20" fontWeight="700" fontFamily="serif">
                  ∑
                </text>
              </svg>
            )}
          </div>
          <div className="brand-text">
            <div className="brand-name">Maths Mayhem 2.0</div>
            <div className="brand-sub">VTU CSE · 1BMATS101</div>
          </div>
        </div>

        <nav className="nav-list">
          <button
            type="button"
            className={`tab${isNavActive('homeView') ? ' on' : ''}`}
            onClick={() => navigate('homeView')}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              <polyline points="9 22 9 12 15 12 15 22" />
            </svg>
            <span>Home</span>
          </button>

          <button
            type="button"
            className={`tab${isNavActive('syllabusView') ? ' on' : ''}`}
            onClick={() => navigate('syllabusView')}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
              <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
            </svg>
            <span>Syllabus</span>
          </button>

          <button
            type="button"
            className={`tab${isNavActive('solverView') ? ' on' : ''}`}
            onClick={() => navigate('solverView')}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="4" y="2" width="16" height="20" rx="2" />
              <line x1="8" y1="6" x2="16" y2="6" />
              <line x1="16" y1="14" x2="16" y2="18" />
              <path d="M16 10h.01" />
              <path d="M12 10h.01" />
              <path d="M8 10h.01" />
              <path d="M12 14h.01" />
              <path d="M8 14h.01" />
              <path d="M12 18h.01" />
              <path d="M8 18h.01" />
            </svg>
            <span>Equation Solver</span>
          </button>

          <button
            type="button"
            className={`tab${isNavActive('practiceView') ? ' on' : ''}`}
            onClick={() => navigate('practiceView')}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
            </svg>
            <span>Practice</span>
          </button>

          <button
            type="button"
            className={`tab${isNavActive('formulaView') ? ' on' : ''}`}
            onClick={() => navigate('formulaView')}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
            </svg>
            <span>Formula Sheet</span>
          </button>

          <button
            type="button"
            className={`tab${isNavActive('historyView') ? ' on' : ''}`}
            onClick={() => navigate('historyView')}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            <span>History</span>
          </button>

          <button
            type="button"
            className={`tab${isNavActive('settingsView') ? ' on' : ''}`}
            onClick={() => navigate('settingsView')}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
            <span>Settings</span>
          </button>
        </nav>

        <div className="sidebar-footer">
          <div className="course-badge">
            <strong>VTU CSE Semester 1</strong>
            1BMATS101 · Calculus &amp; Linear Algebra
          </div>
          <div className="status-box">
            <div>
              <span className={`dot${isOnline ? '' : ' off'}`} />
              <span>{isOnline ? 'Online · Offline cache ready' : 'Offline Mode Active'}</span>
            </div>
            {installPrompt && (
              <button
                type="button"
                className="btn sm alt"
                style={{ width: '100%', marginTop: '8px', justifyContent: 'center' }}
                onClick={handleTriggerInstall}
              >
                Install App
              </button>
            )}
          </div>
        </div>
      </aside>

      <div className="app-shell">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="menu-btn"
              aria-label="Open navigation"
              onClick={() => setSidebarOpen(true)}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
            <span className="topbar-title">{VIEW_TITLES[activeView]}</span>
            <span className="topbar-course">1BMATS101 · Sem 1</span>
          </div>

          <div className="topbar-right">
            <div className="top-search-wrap" ref={searchWrapRef}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                className="top-search-input"
                type="search"
                placeholder="Search topics or formulas..."
                autoComplete="off"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(Boolean(e.target.value.trim()));
                }}
                onFocus={() => {
                  if (searchQuery.trim()) setSearchOpen(true);
                }}
              />
              {searchOpen && searchQuery.trim() && (
                <div className="search-dropdown">
                  {!searchHits.length ? (
                    <div className="search-item">
                      <small>No matching 1BMATS101 topics found.</small>
                    </div>
                  ) : (
                    searchHits.map((hit) => (
                      <button
                        type="button"
                        className="search-item"
                        key={hit.topicId}
                        onClick={() => {
                          setSearchOpen(false);
                          setSearchQuery('');
                          handleOpenTopicInSolver(hit.topicId, undefined, false);
                        }}
                      >
                        <strong>{hit.title}</strong>
                        <small>{hit.sub}</small>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              className="icon-btn"
              title="Toggle Light / Dark Mode"
              aria-label="Toggle Light / Dark Mode"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
            >
              {theme === 'dark' ? (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="5" />
                  <line x1="12" y1="1" x2="12" y2="3" />
                  <line x1="12" y1="21" x2="12" y2="23" />
                  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                  <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                  <line x1="1" y1="12" x2="3" y2="12" />
                  <line x1="21" y1="12" x2="23" y2="12" />
                  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                  <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              )}
            </button>
          </div>
        </header>

        <main>
          {!isOnline && (
            <div className="offline-banner no-print" role="status">
              <strong>Offline Mode Active:</strong> Solvers, Practice, Formula Sheet, and local
              History continue to work offline using cached assets.
            </div>
          )}
          {activeView === 'homeView' && <HomeView onNavigate={navigate} />}

          {activeView === 'solverView' && (
            <SolverView
              activeModFilter={activeModFilter}
              activeTopic={activeTopic}
              formValues={formValues}
              solverBlocks={solverBlocks}
              hasSolvedOutput={hasSolvedOutput}
              emptyNote={solverEmptyNote}
              onSelectModuleFilter={handleSelectModuleFilter}
              onSelectTopic={handleSelectTopic}
              onFieldChange={handleFieldChange}
              onLoadExample={handleLoadExample}
              onSolve={() => solveNow(activeTopic, formValues, true)}
              onClearOutput={handleClearOutput}
              onNavigate={navigate}
            />
          )}

          {activeView === 'syllabusView' && (
            <SyllabusView
              onOpenTopicInSolver={(topicId) => handleOpenTopicInSolver(topicId, undefined, false)}
              onNavigate={navigate}
            />
          )}

          {activeView === 'practiceView' && (
            <PracticeView
              onOpenProblemInSolver={(topicId, vals) =>
                handleOpenTopicInSolver(topicId, vals, true)
              }
              onNavigate={navigate}
            />
          )}

          {activeView === 'formulaView' && (
            <FormulaView
              onNavigate={navigate}
              onOpenTopicInSolver={(topicId) => handleOpenTopicInSolver(topicId, undefined, false)}
            />
          )}

          {activeView === 'historyView' && (
            <HistoryView
              history={history}
              onLoadHistoryItem={handleLoadHistoryItem}
              onClearHistory={clearHistory}
            />
          )}

          {activeView === 'settingsView' && (
            <SettingsView
              theme={theme}
              isOnline={isOnline}
              canInstall={Boolean(installPrompt)}
              onSetTheme={setTheme}
              onTriggerInstall={handleTriggerInstall}
              onClearHistory={clearHistory}
            />
          )}
        </main>
      </div>
    </div>
  );
}
