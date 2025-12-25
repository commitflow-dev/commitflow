import { useMemo } from "react";
import type { HeatmapProps } from "./types";
import { cn } from "./lib/utils";

/**
 * Heatmap - GitHub-style contribution graph
 * Pure functional component, fully Tailwind CSS driven
 */
export function Heatmap({
  data,
  onDayClick,
  theme = "light",
  className,
  showLegend = true,
}: HeatmapProps) {
  const { contributions, dateRange } = data;

  // Calculate start date - derived state
  const startDate = useMemo(() => {
    const endDate = new Date(dateRange.end * 1000);
    let start = new Date(dateRange.start * 1000);

    // If range is too small, extend to show 52 weeks
    const minDate = new Date(endDate);
    minDate.setDate(minDate.getDate() - 52 * 7); // 52 weeks back

    if (start > minDate) {
      start = minDate;
    }

    // Align start to Sunday
    const dayOfWeek = start.getDay();
    start.setDate(start.getDate() - dayOfWeek);
    start.setHours(0, 0, 0, 0);
    
    return start;
  }, [dateRange]);

  // Generate grid data - pure function
  const grid = useMemo(() => {
    const weeks: Record<string, number>[] = [];
    const endDate = new Date(dateRange.end * 1000);
    
    // Build complete date range
    const currentDate = new Date(startDate);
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

      const dow = currentDate.getDay();
      currentWeek[dow.toString()] = level;

      if (dow === 6 || currentDate.getTime() === endDate.getTime()) {
        weeks.push(currentWeek);
        currentWeek = {};
      }

      currentDate.setDate(currentDate.getDate() + 1);
    }

    return weeks;
  }, [contributions, dateRange, startDate]);

  const getLevelColor = (level: number): string => {
    const colors =
      theme === "dark"
        ? [
            "bg-gray-800", // level 0 - empty (more visible)
            "bg-green-950", // level 1
            "bg-green-800", // level 2
            "bg-green-600", // level 3
            "bg-green-400", // level 4
          ]
        : [
            "bg-gray-200", // level 0 - empty (more visible)
            "bg-green-100", // level 1
            "bg-green-300", // level 2
            "bg-green-500", // level 3
            "bg-green-700", // level 4
          ];
    return colors[level] || colors[0];
  };

  const handleDayClick = (weekIndex: number, dayOfWeek: number) => {
    if (!onDayClick) return;

    const targetDate = new Date(startDate);
    targetDate.setDate(targetDate.getDate() + weekIndex * 7 + dayOfWeek);

    const dateStr = targetDate.toISOString().split("T")[0];
    // Allow clicking on empty days too (to see empty timeline)
    if (contributions[dateStr] || true) {
       onDayClick(dateStr, contributions[dateStr]);
    }
  };

  return (
    <div className={cn("w-full", className)}>
      {/* Debug info */}
      <div className="text-xs text-gray-600 dark:text-gray-400 mb-2 p-2 bg-transparent rounded">
        Grid: {grid.length} weeks ({grid.length * 7} days total) | DateRange:{" "}
        {new Date(dateRange.start * 1000).toLocaleDateString()} -{" "}
        {new Date(dateRange.end * 1000).toLocaleDateString()}
      </div>

      <div className="flex gap-1.5 justify-center overflow-x-auto pb-2">
        {grid.map((week, weekIndex) => (
          <div key={weekIndex} className="flex flex-col gap-1.5">
            {Array.from({ length: 7 }, (_, dayOfWeek) => {
              const level = week[dayOfWeek.toString()] ?? 0;
              return (
                <div
                  key={`${weekIndex}-${dayOfWeek}`}
                  className={cn(
                    "w-4 h-4 rounded-sm transition-transform duration-100 flex-shrink-0",
                    getLevelColor(level),
                    onDayClick &&
                      "cursor-pointer hover:scale-125 hover:ring-2 hover:ring-gray-400",
                  )}
                  onClick={() => handleDayClick(weekIndex, dayOfWeek)}
                  title={`${level} contributions`}
                />
              );
            })}
          </div>
        ))}
      </div>

      {showLegend && (
        <div
          className={cn(
            "flex items-center gap-1.5 mt-3 text-xs",
            theme === "dark" ? "text-gray-400" : "text-gray-600",
          )}
        >
          <span>Less</span>
          {Array.from({ length: 5 }, (_, i) => (
            <div
              key={i}
              className={cn("w-4 h-4 rounded-sm", getLevelColor(i))}
            />
          ))}
          <span>More</span>
        </div>
      )}
    </div>
  );
}
