import { useMemo } from "react";
import type { TimelineProps } from "./types";
import { cn } from "./lib/utils";

/**
 * Timeline - Chronological commit history (Changelog style)
 * Pure functional component, fully Tailwind CSS driven
 * Displays all commits in reverse chronological order
 */
export function Timeline({
  data,
  theme = "light",
  className,
}: TimelineProps) {
  // Transform contributions into chronological list
  const timelineData = useMemo(() => {
    const { contributions } = data;
    const dates = Object.keys(contributions).sort((a, b) => 
      new Date(b).getTime() - new Date(a).getTime()
    );

    return dates.map(date => {
      const dayContributions = contributions[date];
      const commits: Array<{
        hash: string;
        message: string;
        author: string;
        timestamp?: number;
      }> = [];

      // Collect all commits from all authors for this date
      Object.entries(dayContributions).forEach(([author, authorData]: [string, any]) => {
        authorData.commits?.forEach((commit: any) => {
          commits.push({
            ...commit,
            author,
          });
        });
      });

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
        <h2 className={cn(
          "text-2xl font-semibold mb-2",
          theme === "dark" ? "text-gray-100" : "text-gray-900"
        )}>
          Changelog
        </h2>
        <p className={cn(
          "text-sm",
          theme === "dark" ? "text-gray-400" : "text-gray-600"
        )}>
          Stay up to date with all of the latest commits and changes
        </p>
      </div>

      {/* Timeline */}
      <div className="space-y-8">
        {timelineData.map(({ date, commits, totalCommits }) => (
          <div key={date} className="relative">
            {/* Date Header */}
            <div className="flex items-center gap-4 mb-4">
              <div className={cn(
                "px-3 py-1 rounded-md text-sm font-medium",
                theme === "dark" 
                  ? "bg-gray-800 text-gray-200" 
                  : "bg-gray-100 text-gray-700"
              )}>
                {new Date(date).toLocaleDateString('en-US', { 
                  month: 'long', 
                  day: 'numeric', 
                  year: 'numeric' 
                })}
              </div>
              <div className={cn(
                "text-xs",
                theme === "dark" ? "text-gray-500" : "text-gray-400"
              )}>
                {totalCommits} {totalCommits === 1 ? 'commit' : 'commits'}
              </div>
            </div>

            {/* Commits List */}
            <div className="space-y-3 pl-4 border-l-2 border-gray-200 dark:border-gray-800">
              {commits.map((commit) => (
                <div
                  key={commit.hash}
                  className={cn(
                    "relative pl-6 pb-3 group",
                  )}
                >
                  {/* Timeline dot */}
                  <div className={cn(
                    "absolute left-[-9px] top-1.5 w-4 h-4 rounded-full border-2",
                    theme === "dark"
                      ? "bg-gray-950 border-blue-500"
                      : "bg-white border-blue-600"
                  )} />

                  {/* Commit content */}
                  <div className="flex items-start gap-3">
                    <code className={cn(
                      "text-xs font-mono flex-shrink-0 mt-0.5",
                      theme === "dark" ? "text-blue-400" : "text-blue-600"
                    )}>
                      {commit.hash.slice(0, 7)}
                    </code>
                    <div className="flex-1 min-w-0">
                      <p className={cn(
                        "text-sm leading-relaxed",
                        theme === "dark" ? "text-gray-300" : "text-gray-700"
                      )}>
                        {commit.message}
                      </p>
                      <p className={cn(
                        "text-xs mt-1",
                        theme === "dark" ? "text-gray-500" : "text-gray-500"
                      )}>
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
        <div className={cn(
          "text-center py-12",
          theme === "dark" ? "text-gray-500" : "text-gray-400"
        )}>
          No commits to display
        </div>
      )}
    </div>
  );
}
