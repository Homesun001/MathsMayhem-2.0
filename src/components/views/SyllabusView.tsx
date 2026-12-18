import { VTU_MODULES, type TopicId } from '../../data/vtuData';
import { fmtEsc } from '../../engine/mathSolvers';
import type { ViewId } from '../../types';

interface SyllabusViewProps {
  onOpenTopicInSolver: (topicId: TopicId) => void;
  onNavigate: (view: ViewId) => void;
}

export function SyllabusView({ onOpenTopicInSolver, onNavigate }: SyllabusViewProps) {
  return (
    <section id="syllabusView">
      <div className="page-header">
        <div>
          <h2>Syllabus: 1BMATS101</h2>
          <p>VTU 2025 Scheme · Calculus and Linear Algebra (CSE Stream · Semester 1)</p>
        </div>
        <button type="button" className="btn alt sm" onClick={() => onNavigate('formulaView')}>
          Open Formula Sheet
        </button>
      </div>

      <div className="syllabus-list">
        {VTU_MODULES.map((mod, idx) => {
          const titleClean = mod.name.replace(/^Module \d+:\s*/i, '');
          return (
            <details className="syl-module" key={mod.id} open={idx === 0}>
              <summary className="syl-summary">
                <div className="syl-head-left">
                  <span className="syl-num">{idx + 1}</span>
                  <div>
                    <strong>
                      Module {idx + 1}: {titleClean}
                    </strong>
                    <small>{mod.topics.length} topics in 1BMATS101</small>
                  </div>
                </div>
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </summary>

              <div className="syl-topics">
                {mod.topics.map((t) => (
                  <div className="syl-topic-row" key={t.id}>
                    <div style={{ flex: 1, minWidth: '220px' }}>
                      <h4>{t.title}</h4>
                      <p dangerouslySetInnerHTML={{ __html: fmtEsc(t.short) }} />
                      <p
                        style={{
                          marginTop: '4px',
                          fontFamily: "'IBM Plex Mono', ui-monospace, monospace",
                          fontSize: '12px',
                        }}
                        dangerouslySetInnerHTML={{ __html: fmtEsc(t.formula) }}
                      />
                    </div>
                    <button
                      type="button"
                      className="btn alt sm"
                      onClick={() => onOpenTopicInSolver(t.id)}
                    >
                      Open in Solver
                    </button>
                  </div>
                ))}
              </div>
            </details>
          );
        })}
      </div>
    </section>
  );
}
