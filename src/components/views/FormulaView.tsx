import { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronDown,
  Copy,
  Download,
  FileText,
  Filter,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  getFormulaCoverageSummary,
  getResolvedFormulaCatalog,
  HANDBOOK_STATUS_META,
  HANDBOOK_SUPPLEMENT_GROUPS,
  type FormulaEntry,
  type HandbookCoverageStatus,
  type ResolvedTopicFormulas,
} from '../../data/formulaData';
import { VTU_MODULES, type TopicId } from '../../data/vtuData';
import type { ViewId } from '../../types';
import { downloadFormulaBookPdf } from '../../utils/formulaPdf';
import { MathKatex } from '../MathKatex';

const BOOKMARK_STORAGE_KEY = 'mathsMayhem_formulaBookmarks_v1';

interface FormulaViewProps {
  onNavigate: (view: ViewId) => void;
  onOpenTopicInSolver?: (topicId: TopicId) => void;
}

function readBookmarks(): string[] {
  try {
    const raw = localStorage.getItem(BOOKMARK_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function FormulaView({ onNavigate, onOpenTopicInSolver }: FormulaViewProps) {
  const catalog = useMemo(() => getResolvedFormulaCatalog(), []);
  const coverage = useMemo(() => getFormulaCoverageSummary(), []);

  const [query, setQuery] = useState('');
  const [activeMod, setActiveMod] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<HandbookCoverageStatus | 'all'>('all');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [showAuditMatrix, setShowAuditMatrix] = useState(false);
  const [showSupplements, setShowSupplements] = useState(false);

  const [bookmarks, setBookmarks] = useState<string[]>(readBookmarks);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [expandedTopics, setExpandedTopics] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    catalog.forEach((item, idx) => {
      init[item.topic.id] = idx < 4; // Expand Module 1 topics by default for fast readability
    });
    return init;
  });

  const [pdfBusy, setPdfBusy] = useState<string | null>(null);
  const [pdfProgress, setPdfProgress] = useState<string>('');
  const [pdfError, setPdfError] = useState<string>('');
  const [selectedModulePdf, setSelectedModulePdf] = useState<string>(VTU_MODULES[0].id);

  useEffect(() => {
    try {
      localStorage.setItem(BOOKMARK_STORAGE_KEY, JSON.stringify(bookmarks));
    } catch {
      // ignore storage quota errors
    }
  }, [bookmarks]);

  const bookmarkSet = useMemo(() => new Set(bookmarks), [bookmarks]);

  const toggleBookmark = (formulaId: string) => {
    setBookmarks((prev) =>
      prev.includes(formulaId) ? prev.filter((id) => id !== formulaId) : [...prev, formulaId]
    );
  };

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((curr) => (curr === key ? null : curr));
    }, 1800);
  };

  const filteredCatalog = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog
      .map((item) => {
        if (activeMod !== 'all' && item.module.id !== activeMod) return null;
        if (statusFilter !== 'all' && item.handbookStatus !== statusFilter) return null;

        const topicMatches =
          !q ||
          item.topic.title.toLowerCase().includes(q) ||
          item.topic.short.toLowerCase().includes(q) ||
          item.module.name.toLowerCase().includes(q) ||
          item.comparisonNote.toLowerCase().includes(q);

        const matchingFormulas = item.formulas.filter((f) => {
          if (onlyBookmarked && !bookmarkSet.has(f.id)) return false;
          if (!q || topicMatches) return true;
          return (
            f.name.toLowerCase().includes(q) ||
            f.plainText.toLowerCase().includes(q) ||
            f.latex.toLowerCase().includes(q) ||
            f.variables.toLowerCase().includes(q) ||
            (f.conditions && f.conditions.toLowerCase().includes(q)) ||
            (f.example && f.example.toLowerCase().includes(q))
          );
        });

        if (!matchingFormulas.length) return null;
        return { ...item, formulas: matchingFormulas };
      })
      .filter((x): x is ResolvedTopicFormulas => x !== null);
  }, [catalog, activeMod, statusFilter, onlyBookmarked, bookmarkSet, query]);

  const groupedByModule = useMemo(() => {
    const groups: Array<{
      moduleId: string;
      moduleNumber: number;
      moduleTitle: string;
      topics: ResolvedTopicFormulas[];
    }> = [];

    VTU_MODULES.forEach((mod, idx) => {
      const topics = filteredCatalog.filter((t) => t.module.id === mod.id);
      if (topics.length) {
        groups.push({
          moduleId: mod.id,
          moduleNumber: idx + 1,
          moduleTitle: mod.name.replace(/^Module \d+:\s*/i, ''),
          topics,
        });
      }
    });
    return groups;
  }, [filteredCatalog]);

  const filteredFormulaCount = useMemo(
    () => filteredCatalog.reduce((acc, item) => acc + item.formulas.length, 0),
    [filteredCatalog]
  );

  const isSearchingOrFiltering = Boolean(
    query.trim() || onlyBookmarked || statusFilter !== 'all' || activeMod !== 'all'
  );

  const setAllExpanded = (expanded: boolean) => {
    const next: Record<string, boolean> = {};
    catalog.forEach((t) => {
      next[t.topic.id] = expanded;
    });
    setExpandedTopics(next);
  };

  const toggleTopic = (topicId: string) => {
    setExpandedTopics((prev) => ({ ...prev, [topicId]: !prev[topicId] }));
  };

  const jumpToTopic = (topicId: TopicId, modId: string) => {
    if (activeMod !== 'all' && activeMod !== modId) {
      setActiveMod(modId);
    }
    setExpandedTopics((prev) => ({ ...prev, [topicId]: true }));
    requestAnimationFrame(() => {
      document.getElementById(`fr-topic-${topicId}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    });
  };

  const handleDownloadPdf = async (modId: string | null) => {
    const key = modId ?? 'complete';
    setPdfBusy(key);
    setPdfError('');
    setPdfProgress('Preparing KaTeX equations & A4 layout...');
    try {
      await downloadFormulaBookPdf({
        moduleId: modId,
        includeSupplements: true,
        onProgress: (_curr, _tot, stage) => setPdfProgress(stage),
      });
    } catch (err) {
      setPdfError(err instanceof Error ? err.message : 'PDF generation failed.');
    } finally {
      setPdfBusy(null);
      setPdfProgress('');
    }
  };

  const renderFormulaCard = (f: FormulaEntry) => {
    const isSaved = bookmarkSet.has(f.id);
    const copiedPlain = copiedKey === `${f.id}-plain`;
    const copiedLatex = copiedKey === `${f.id}-latex`;

    return (
      <article className="fr-formula-card" key={f.id}>
        <div className="fr-formula-head">
          <div className="fr-formula-title-wrap">
            <h5 className="fr-formula-name">{f.name}</h5>
            <div className="fr-formula-badges">
              <span className="fr-cat-badge">{CATEGORY_LABELS[f.category]}</span>
              {f.handbookRef && <span className="fr-ref-badge">{f.handbookRef}</span>}
            </div>
          </div>
          <div className="fr-formula-actions">
            <button
              type="button"
              className="fr-icon-btn"
              title="Copy readable formula"
              onClick={() => handleCopy(f.plainText, `${f.id}-plain`)}
            >
              {copiedPlain ? <Check size={14} /> : <Copy size={14} />}
              <span>{copiedPlain ? 'Copied' : 'Copy'}</span>
            </button>
            <button
              type="button"
              className="fr-icon-btn"
              title="Copy LaTeX source"
              onClick={() => handleCopy(f.latex, `${f.id}-latex`)}
            >
              {copiedLatex ? <Check size={14} /> : <FileText size={14} />}
              <span>{copiedLatex ? 'Copied' : 'LaTeX'}</span>
            </button>
            <button
              type="button"
              className={`fr-icon-btn fr-bm-btn${isSaved ? ' saved' : ''}`}
              aria-pressed={isSaved}
              title={isSaved ? 'Remove bookmark' : 'Bookmark formula'}
              onClick={() => toggleBookmark(f.id)}
            >
              <Bookmark size={14} fill={isSaved ? 'currentColor' : 'none'} />
            </button>
          </div>
        </div>

        <div className="fr-math-box">
          <MathKatex latex={f.latex} displayMode />
        </div>

        <div className="fr-formula-details">
          <p>
            <strong>Symbols &amp; Variables:</strong> {f.variables}
          </p>
          {f.conditions && (
            <p className="fr-cond-line">
              <strong>Conditions &amp; Restrictions:</strong> {f.conditions}
            </p>
          )}
          {f.example && (
            <p className="fr-ex-line">
              <strong>Example:</strong> {f.example}
            </p>
          )}
        </div>
      </article>
    );
  };

  return (
    <section id="formulaView" className="fr-root">
      {/* Page Header & Primary PDF Export */}
      <div className="page-header fr-page-header">
        <div>
          <div className="fr-eyebrow">VTU 1BMATS101 · 2025 SCHEME</div>
          <h2>Formula Reference Centre</h2>
          <p>
            Verified mathematical equations across all 5 modules &amp; 17 solvers, cross-checked
            against your uploaded VTU MATDIP Formula Handbook.
          </p>
        </div>
        <div className="fr-header-actions">
          <button
            type="button"
            className="btn fr-download-main"
            disabled={pdfBusy !== null}
            onClick={() => handleDownloadPdf(null)}
          >
            <Download size={16} />
            {pdfBusy === 'complete'
              ? pdfProgress || 'Generating PDF...'
              : 'Download Complete Formula Book PDF'}
          </button>
          <button type="button" className="btn alt sm" onClick={() => onNavigate('syllabusView')}>
            Syllabus
          </button>
        </div>
      </div>

      {/* PDF Export Bar (Module-wise PDF + Status) */}
      <div className="fr-export-strip">
        <div className="fr-export-left">
          <Sparkles size={16} className="fr-gold-icon" />
          <div>
            <strong>A4 Formula Book &amp; Module Sheets</strong>
            <span>
              Includes cover page, Table of Contents, KaTeX equations, conditions, and page numbers.
            </span>
          </div>
        </div>
        <div className="fr-export-controls">
          <select
            aria-label="Select module for individual PDF export"
            className="fr-mod-select"
            value={selectedModulePdf}
            onChange={(e) => setSelectedModulePdf(e.target.value)}
          >
            {VTU_MODULES.map((m, idx) => (
              <option key={m.id} value={m.id}>
                Mod {idx + 1}: {m.name.split(':')[1]?.trim() ?? m.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn alt sm"
            disabled={pdfBusy !== null}
            onClick={() => handleDownloadPdf(selectedModulePdf)}
          >
            <Download size={14} />
            {pdfBusy === selectedModulePdf ? 'Generating...' : 'Download Module PDF'}
          </button>
        </div>
      </div>

      {pdfError && (
        <div className="fr-alert-error" role="alert">
          PDF export error: {pdfError}
        </div>
      )}

      {/* Handbook Coverage Verification Strip */}
      <div className="fr-audit-panel">
        <div className="fr-audit-top">
          <div className="fr-audit-title">
            <ShieldCheck size={18} className="fr-gold-icon" />
            <div>
              <strong>VTU Handbook Coverage Verification</strong>
              <span>
                Uploaded MATDIP Handbook (2002–2018 schemes, 11 pp.) vs. Current 1BMATS101 (17
                Solvers)
              </span>
            </div>
          </div>
          <button
            type="button"
            className="btn alt sm"
            onClick={() => setShowAuditMatrix((v) => !v)}
          >
            {showAuditMatrix ? 'Hide Audit Table' : 'Inspect Coverage Matrix'}
          </button>
        </div>

        <div className="fr-audit-stats">
          <button
            type="button"
            className={`fr-stat-chip${statusFilter === 'all' ? ' active' : ''}`}
            onClick={() => setStatusFilter('all')}
          >
            <strong>
              {coverage.availableInWebsiteCount} / {coverage.totalTopics}
            </strong>
            <span>
              Available in Website ({coverage.totalTopicFormulas} formulas · +
              {coverage.totalSupplementFormulas} extras)
            </span>
          </button>
          <button
            type="button"
            className={`fr-stat-chip fr-stat-covered${statusFilter === 'covered' ? ' active' : ''}`}
            onClick={() =>
              setStatusFilter((s) => (s === 'covered' ? 'all' : 'covered'))
            }
          >
            <strong>{coverage.coveredTopics.length}</strong>
            <span>Covered by Handbook</span>
          </button>
          <button
            type="button"
            className={`fr-stat-chip fr-stat-partial${statusFilter === 'partial' ? ' active' : ''}`}
            onClick={() =>
              setStatusFilter((s) => (s === 'partial' ? 'all' : 'partial'))
            }
          >
            <strong>{coverage.partialTopics.length}</strong>
            <span>Requires Verification</span>
          </button>
          <button
            type="button"
            className={`fr-stat-chip fr-stat-missing${statusFilter === 'missing' ? ' active' : ''}`}
            onClick={() =>
              setStatusFilter((s) => (s === 'missing' ? 'all' : 'missing'))
            }
          >
            <strong>{coverage.missingTopics.length}</strong>
            <span>Missing from Handbook</span>
          </button>
        </div>

        {showAuditMatrix && (
          <div className="fr-audit-table-wrap">
            <table className="fr-audit-table">
              <thead>
                <tr>
                  <th>Module</th>
                  <th>Topic (1BMATS101)</th>
                  <th>Website</th>
                  <th>Uploaded Handbook</th>
                  <th>Audit Note</th>
                </tr>
              </thead>
              <tbody>
                {catalog.map((item) => (
                  <tr key={item.topic.id}>
                    <td>Mod {item.moduleNumber}</td>
                    <td>
                      <button
                        type="button"
                        className="fr-link-btn"
                        onClick={() => {
                          setStatusFilter('all');
                          setShowAuditMatrix(false);
                          jumpToTopic(item.topic.id, item.module.id);
                        }}
                      >
                        {item.topic.title}
                      </button>
                    </td>
                    <td>
                      <span className="fr-pill-ok">Available</span>
                    </td>
                    <td>
                      <span className={`fr-status-pill fr-status-${item.handbookStatus}`}>
                        {HANDBOOK_STATUS_META[item.handbookStatus].label}
                      </span>
                    </td>
                    <td>{item.comparisonNote}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Search, Module Tabs & Controls */}
      <div className="fr-controls-card">
        <div className="fr-search-row">
          <div className="fr-search-wrap">
            <Search size={16} className="fr-search-ico" />
            <input
              type="text"
              className="fr-search-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search formulas, theorems, symbols, or topics (e.g. Jacobian, Rank-Nullity, Gram-Schmidt, Curl)..."
            />
            {query && (
              <button
                type="button"
                className="fr-clear-x"
                aria-label="Clear search"
                onClick={() => setQuery('')}
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="fr-toolbar-btns">
            <button
              type="button"
              className={`fr-filter-btn${onlyBookmarked ? ' active' : ''}`}
              onClick={() => setOnlyBookmarked((v) => !v)}
            >
              <Bookmark size={14} fill={onlyBookmarked ? 'currentColor' : 'none'} />
              Saved ({bookmarks.length})
            </button>
            <button
              type="button"
              className="fr-filter-btn"
              onClick={() => setAllExpanded(true)}
            >
              Expand All
            </button>
            <button
              type="button"
              className="fr-filter-btn"
              onClick={() => setAllExpanded(false)}
            >
              Collapse All
            </button>
          </div>
        </div>

        <div className="module-tabs fr-mod-tabs">
          <button
            type="button"
            className={`mod-tab${activeMod === 'all' ? ' on' : ''}`}
            onClick={() => setActiveMod('all')}
          >
            All 5 Modules
          </button>
          {VTU_MODULES.map((mod, idx) => {
            const shortTitle = mod.name.split(':')[1].trim().split('(')[0].trim();
            return (
              <button
                type="button"
                key={mod.id}
                className={`mod-tab${activeMod === mod.id ? ' on' : ''}`}
                onClick={() => setActiveMod(mod.id)}
              >
                Mod {idx + 1}: {shortTitle}
              </button>
            );
          })}
        </div>

        {/* Quick Topic Jump Bar */}
        <div className="fr-jump-row">
          <span className="fr-jump-label">
            <Filter size={12} />
            Quick jump ({filteredCatalog.length} topics · {filteredFormulaCount} formulas):
          </span>
          <div className="fr-jump-pills">
            {filteredCatalog.map((item) => (
              <button
                type="button"
                key={item.topic.id}
                className="fr-jump-pill"
                onClick={() => jumpToTopic(item.topic.id, item.module.id)}
              >
                M{item.moduleNumber}: {item.topic.title.split('(')[0].split(':')[0].trim()}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Module & Topic Formula Sections */}
      {!groupedByModule.length ? (
        <div className="panel fr-empty-state">
          <h3>No matching formulas</h3>
          <p>
            No formulas match your current search or filter settings.
          </p>
          <button
            type="button"
            className="btn alt sm"
            onClick={() => {
              setQuery('');
              setActiveMod('all');
              setStatusFilter('all');
              setOnlyBookmarked(false);
            }}
          >
            Reset all filters
          </button>
        </div>
      ) : (
        <div className="fr-modules-stack">
          {groupedByModule.map((grp) => (
            <section className="fr-module-block" key={grp.moduleId}>
              <div className="fr-module-banner">
                <div>
                  <span className="fr-mod-kicker">MODULE {grp.moduleNumber}</span>
                  <h3>{grp.moduleTitle}</h3>
                </div>
                <div className="fr-module-banner-right">
                  <span className="fr-mod-count">
                    {grp.topics.length} {grp.topics.length === 1 ? 'topic' : 'topics'}
                  </span>
                  <button
                    type="button"
                    className="btn alt sm"
                    disabled={pdfBusy !== null}
                    onClick={() => handleDownloadPdf(grp.moduleId)}
                  >
                    <Download size={13} />
                    {pdfBusy === grp.moduleId ? 'Exporting...' : `Mod ${grp.moduleNumber} PDF`}
                  </button>
                </div>
              </div>

              <div className="fr-topics-list">
                {grp.topics.map((item) => {
                  const isOpen = isSearchingOrFiltering || Boolean(expandedTopics[item.topic.id]);
                  const statusMeta = HANDBOOK_STATUS_META[item.handbookStatus];

                  return (
                    <div
                      className={`fr-topic-card${isOpen ? ' open' : ''}`}
                      id={`fr-topic-${item.topic.id}`}
                      key={item.topic.id}
                    >
                      <div className="fr-topic-header">
                        <button
                          type="button"
                          className="fr-topic-toggle"
                          aria-expanded={isOpen}
                          onClick={() => toggleTopic(item.topic.id)}
                        >
                          <span className={`fr-chevron${isOpen ? ' open' : ''}`}>
                            <ChevronDown size={17} />
                          </span>
                          <div className="fr-topic-heading">
                            <div className="fr-topic-title-row">
                              <h4>{item.topic.title}</h4>
                              <span className={`fr-status-pill fr-status-${item.handbookStatus}`}>
                                {statusMeta.badge}
                              </span>
                              <span className="fr-count-pill">
                                {item.formulas.length}{' '}
                                {item.formulas.length === 1 ? 'formula' : 'formulas'}
                              </span>
                            </div>
                            <p className="fr-topic-audit-note">{item.comparisonNote}</p>
                          </div>
                        </button>

                        {onOpenTopicInSolver && (
                          <button
                            type="button"
                            className="btn alt sm fr-solver-btn"
                            onClick={() => onOpenTopicInSolver(item.topic.id)}
                          >
                            Open in Solver
                          </button>
                        )}
                      </div>

                      {isOpen && (
                        <div className="fr-topic-body">
                          {item.formulas.map((f) => renderFormulaCard(f))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Supplementary Uploaded Handbook Foundations */}
      <div className="fr-supplement-box">
        <div className="fr-supplement-head">
          <div>
            <h4>Uploaded MATDIP Handbook Extras (Outside 1BMATS101’s 17 Solvers)</h4>
            <p>
              The uploaded 11-page VTU III/IV Sem MATDIP Handbook also includes Reduction Formulae,
              Beta–Gamma Integrals, Multiple Integrals, and Complex Numbers.
            </p>
          </div>
          <button
            type="button"
            className="btn alt sm"
            onClick={() => setShowSupplements((v) => !v)}
          >
            {showSupplements ? 'Hide Supplement' : 'View Handbook Extras'}
          </button>
        </div>

        {showSupplements && (
          <div className="fr-supplement-body">
            {HANDBOOK_SUPPLEMENT_GROUPS.map((grp) => (
              <div className="fr-topic-card open" key={grp.id}>
                <div className="fr-topic-header fr-topic-header-static">
                  <div className="fr-topic-heading">
                    <div className="fr-topic-title-row">
                      <h4>{grp.title}</h4>
                      <span className="fr-status-pill fr-status-covered">{grp.handbookPages}</span>
                    </div>
                    <p className="fr-topic-audit-note">{grp.note}</p>
                  </div>
                </div>
                <div className="fr-topic-body">
                  {grp.formulas.map((f) => renderFormulaCard(f))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
