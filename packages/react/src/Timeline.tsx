import type { TimelineProps } from "./types";

/**
 * Timeline - Detailed commit list for selected date
 * Pure functional component, no side effects
 */
export function Timeline({
  data,
  selectedDate,
  onClose,
  theme = "light",
}: TimelineProps) {
  if (!selectedDate) return null;
  const contributions = data.contributions[selectedDate];

  if (!contributions) return null;

  return (
    <div className={`commitflow-timeline commitflow-timeline--${theme}`}>
      <div className="commitflow-timeline__header">
        <h3 className="commitflow-timeline__title">{selectedDate}</h3>
        {onClose && (
          <button className="commitflow-timeline__close" onClick={onClose}>
            ×
          </button>
        )}
      </div>

      <div className="commitflow-timeline__content">
        {Object.entries(contributions).map(([author, data]: [string, any]) => (
          <div key={author} className="commitflow-timeline__author">
            <div className="commitflow-timeline__author-header">
              <span className="commitflow-timeline__author-name">{author}</span>
              <span className="commitflow-timeline__commit-count">
                {data?.count || 0} commits
              </span>
            </div>
            <ul className="commitflow-timeline__commits">
              {data?.commits?.map((commit: any) => (
                <li key={commit.hash} className="commitflow-timeline__commit">
                  <code className="commitflow-timeline__hash">
                    {commit.hash.slice(0, 7)}
                  </code>
                  <span className="commitflow-timeline__message">
                    {commit.message}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
