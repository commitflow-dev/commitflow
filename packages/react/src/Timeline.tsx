import { useMemo } from "react";
import type { TimelineProps } from "./types";
import { cn } from "./lib/utils";

/**
 * Timeline - Chronological commit history (Changelog style)
 * Pure functional component, fully Tailwind CSS driven
 * Uses CSS variables for theming (shadcn/ui style)
 */
export function Timeline({ data, theme = "light", className }: TimelineProps) {
  // Transform contributions into chronological list
  const timelineData = useMemo(() => {
    const { contributions } = data;
    const dates = Object.keys(contributions).sort(
      (a, b) => new Date(b).getTime() - new Date(a).getTime(),
    );

    return dates.map((date) => {
      const dayContributions = contributions[date];
      const commits: Array<{
        hash: string;
        message: string;
        author: string;
        timestamp?: number;
      }> = [];

      // Collect all commits from all authors for this date
      Object.entries(dayContributions).forEach(
        ([author, authorData]: [string, any]) => {
          authorData.commits?.forEach((commit: any) => {
            commits.push({
              ...commit,
              author,
            });
          });
        },
      );

      return {
        date,
        commits,
        totalCommits: commits.length,
      };
    });
  }, [data]);

  return (
    <div className={cn("w-full", className)}>
      {/* Header */}
      <div className="mb-8">
        <h2 className="text-2xl font-semibold mb-2">Changelog</h2>
        <p className="text-sm text-muted-foreground">
          Stay up to date with all of the latest commits and changes
        </p>
      </div>

      {/* Timeline */}
      <div className="space-y-8">
        {timelineData.map(({ date, commits, totalCommits }) => (
          <div key={date} className="relative">
            {/* Date Header */}
            <div className="flex items-center gap-4 mb-4">
              <div className="px-3 py-1 rounded-md text-sm font-medium bg-secondary text-secondary-foreground">
                {new Date(date).toLocaleDateString("en-US", {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
              </div>
              <div className="text-xs text-muted-foreground">
                {totalCommits} {totalCommits === 1 ? "commit" : "commits"}
              </div>
            </div>

            {/* Commits List */}
            <div className="space-y-3 pl-4 border-l-2 border-border">
              {commits.map((commit) => (
                <div key={commit.hash} className="relative pl-6 pb-3 group">
                  {/* Timeline dot */}
                  <div
                    className={cn(
                      "absolute left-[-9px] top-1.5 w-4 h-4 rounded-full border-2 bg-background",
                      theme === "dark" ? "border-primary" : "border-primary",
                    )}
                  />

                  {/* Commit content */}
                  <div className="flex items-start gap-3">
                    <code className="text-xs font-mono flex-shrink-0 mt-0.5 text-primary">
                      {commit.hash.slice(0, 7)}
                    </code>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm leading-relaxed">
                        {commit.message}
                      </p>
                      <p className="text-xs mt-1 text-muted-foreground">
                        by {commit.author}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {timelineData.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          No commits to display
        </div>
      )}
    </div>
  );
}
