import type { HistoryItem } from '../../types';

interface HistoryViewProps {
  history: HistoryItem[];
  onLoadHistoryItem: (item: HistoryItem) => void;
  onClearHistory: () => void;
}

export function HistoryView({
  history,
  onLoadHistoryItem,
  onClearHistory,
}: HistoryViewProps) {
  return (
    <section id="historyView">
      <div className="page-header">
        <div>
          <h2>Saved Solving History</h2>
          <p>Calculations stored locally in your browser for offline review</p>
        </div>
        <button type="button" className="btn alt sm" onClick={onClearHistory}>
          Clear History
        </button>
      </div>

      {!history.length ? (
        <div className="card">
          <p className="fb-note">
            No saved problems yet. Solve any question in Solvers and it will appear here offline.
          </p>
        </div>
      ) : (
        <div>
          {history.map((item) => (
            <div className="hist-item" key={item.id}>
              <div>
                <strong>{item.title}</strong>
                <small>
                  {item.summary} · {item.time}
                </small>
              </div>
              <button
                type="button"
                className="btn sm"
                onClick={() => onLoadHistoryItem(item)}
              >
                Load &amp; Solve
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
