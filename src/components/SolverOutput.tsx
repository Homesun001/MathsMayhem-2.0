import { beautifyHTML, fmtEsc, type SolverBlock } from '../engine/mathSolvers';
import { PolarPlot, Surface3DPlot } from './CanvasPlots';

export function SolverOutput({
  blocks,
  emptyMessage,
}: {
  blocks: SolverBlock[];
  emptyMessage?: string;
}) {
  if (!blocks.length) {
    return (
      <p className="fb-note">
        {emptyMessage || 'Select a topic and click Solve with VTU Steps to view the derivation and final answer.'}
      </p>
    );
  }

  return (
    <div>
      {blocks.map((block, idx) => {
        if (block.type === 'formula') {
          return (
            <div className="formula-box" key={idx}>
              <div className="fb-title">{block.title}</div>
              <div className="fb-body" dangerouslySetInnerHTML={{ __html: fmtEsc(block.body) }} />
              {block.note && (
                <div className="fb-note" dangerouslySetInnerHTML={{ __html: fmtEsc(block.note) }} />
              )}
            </div>
          );
        }

        if (block.type === 'step') {
          return (
            <div className="step" key={idx}>
              <h3>{block.title}</h3>
              {block.body && <pre dangerouslySetInnerHTML={{ __html: fmtEsc(block.body) }} />}
              {block.explain && (
                <div className="explain" dangerouslySetInnerHTML={{ __html: beautifyHTML(block.explain) }} />
              )}
            </div>
          );
        }

        if (block.type === 'table') {
          return (
            <div className="step" key={idx}>
              <h3>{block.title}</h3>
              <div className="tw">
                <table>
                  <thead>
                    <tr>
                      {block.headers.map((h, hi) => (
                        <th key={hi} dangerouslySetInnerHTML={{ __html: fmtEsc(h) }} />
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, ri) => (
                      <tr key={ri}>
                        {row.map((cell, ci) => (
                          <td key={ci} dangerouslySetInnerHTML={{ __html: fmtEsc(cell) }} />
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {block.explain && (
                <div className="explain" dangerouslySetInnerHTML={{ __html: beautifyHTML(block.explain) }} />
              )}
            </div>
          );
        }

        if (block.type === 'subhead') {
          return (
            <h3 className="subhead" key={idx} dangerouslySetInnerHTML={{ __html: fmtEsc(block.text) }} />
          );
        }

        if (block.type === 'ans') {
          return (
            <div className="ans" key={idx} dangerouslySetInnerHTML={{ __html: beautifyHTML(block.html) }} />
          );
        }

        if (block.type === 'err') {
          return (
            <div className="card err-card" key={idx}>
              <div className="err">{block.text}</div>
              {block.hint && <p className="fb-note" style={{ marginBottom: 0 }}>{block.hint}</p>}
            </div>
          );
        }

        if (block.type === 'plot3d') {
          return (
            <div className="step" key={idx}>
              <h3>{block.title}</h3>
              <Surface3DPlot fnExpr={block.fnExpr} pts={block.pts} />
            </div>
          );
        }

        if (block.type === 'plotPolar') {
          return (
            <div className="step" key={idx}>
              <h3>{block.title}</h3>
              <PolarPlot r1Expr={block.r1Expr} r2Expr={block.r2Expr} thMark={block.thMark} />
            </div>
          );
        }

        return null;
      })}
    </div>
  );
}
