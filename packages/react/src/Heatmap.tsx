import { useMemo } from "react";
import type { HeatmapProps } from "./types";

// Color scale for contribution levels (GitHub-style)
const LEVEL_COLORS = {
  light: ["#ebedf0", "#9be9a8", "#40c463", "#30a14e", "#216e39"],
  dark: ["#161b22", "#0e4429", "#006d32", "#26a641", "#39d353"],
};

/**
 * Heatmap - GitHub-style contribution graph
 * Pure functional component, no side effects
 */
export function Heatmap({ data, onDayClick, theme = "light" }: HeatmapProps) {
  const { contributions, dateRange } = data;

  // Generate grid data - pure function
  const grid = useMemo(() => {
    const weeks: Record<string, number>[] = [];
    const startDate = new Date(dateRange.start * 1000);
    const endDate = new Date(dateRange.end * 1000);

    // Build complete date range
    const currentDate = new Date(startDate);
    currentDate.setHours(0, 0, 0, 0);

    let currentWeek: Record<string, number> = {};

    while (currentDate <= endDate) {
      const dateStr = currentDate.toISOString().split("T")[0];
      const dayContributions = contributions[dateStr];
      const totalCommits = dayContributions
        ? Object.values(dayContributions).reduce(
            (sum: number, item: any) => sum + (item.count || 0),
            0,
          )
        : 0;
      const level =
        totalCommits > 0
          ? Math.min(4, Math.ceil(Math.log10(totalCommits + 1)))
          : 0;

      const dayOfWeek = currentDate.getDay();
      currentWeek[dayOfWeek.toString()] = level;

      if (dayOfWeek === 6 || currentDate.getTime() === endDate.getTime()) {
        weeks.push(currentWeek);
        currentWeek = {};
      }

      currentDate.setDate(currentDate.getDate() + 1);
    }

    return weeks;
  }, [contributions, dateRange]);

  const getLevelColor = (level: number): string => {
    return LEVEL_COLORS[theme][level] || LEVEL_COLORS[theme][0];
  };

  const handleDayClick = (weekIndex: number, dayOfWeek: number) => {
    if (!onDayClick) return;

    const startDate = new Date(dateRange.start * 1000);
    const targetDate = new Date(startDate);
    targetDate.setDate(targetDate.getDate() + weekIndex * 7 + dayOfWeek);

    const dateStr = targetDate.toISOString().split("T")[0];
    if (contributions[dateStr]) {
      onDayClick(dateStr, contributions[dateStr]);
    }
  };

  return (
    <div className="commitflow-heatmap">
      <div className="commitflow-heatmap__grid">
        {grid.map((week, weekIndex) => (
          <div key={weekIndex} className="commitflow-heatmap__week">
            {Array.from({ length: 7 }, (_, dayOfWeek) => {
              const level = week[dayOfWeek.toString()] ?? 0;
              return (
                <div
                  key={`${weekIndex}-${dayOfWeek}`}
                  className="commitflow-heatmap__day"
                  style={{
                    backgroundColor: getLevelColor(level),
                    cursor: onDayClick ? "pointer" : "default",
                  }}
                  onClick={() => handleDayClick(weekIndex, dayOfWeek)}
                  title={`${level} contributions`}
                />
              );
            })}
          </div>
        ))}
      </div>
      <div className="commitflow-heatmap__legend">
        <span>Less</span>
        {LEVEL_COLORS[theme].map((color, i) => (
          <div
            key={i}
            className="commitflow-heatmap__legend-item"
            style={{ backgroundColor: color }}
          />
        ))}
        <span>More</span>
      </div>
    </div>
  );
}
