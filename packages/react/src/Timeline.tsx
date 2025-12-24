import type { TimelineProps } from "./types";
import { cn } from "./lib/utils";

/**
 * Timeline - Detailed commit list for selected date
 * Pure functional component, fully Tailwind CSS driven
 * shadcn/ui pattern: Dialog/Sheet-like composition
 */
export function Timeline({
  data,
  selectedDate,
  onClose,
  theme = "light",
  className,
}: TimelineProps) {
  if (!selectedDate) return null;
  const contributions = data.contributions[selectedDate];

  if (!contributions) return null;

  return (
    <div
      className={cn(
        "fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-lg border shadow-lg max-w-2xl w-[90vw] max-h-[80vh] overflow-auto z-50",
        theme === "dark"
          ? "bg-gray-950 border-gray-800"
          : "bg-white border-gray-200",
        className,
      )}
    >
      {/* Header */}
      <div
        className={cn(
          "flex justify-between items-center p-4 border-b",
          theme === "dark" ? "border-gray-800" : "border-gray-200",
        )}
      >
        <h3 className="text-lg font-semibold">{selectedDate}</h3>
        {onClose && (
          <button
            onClick={onClose}
            className={cn(
              "w-8 h-8 flex items-center justify-center rounded transition-colors",
              theme === "dark"
                ? "hover:bg-gray-800 text-gray-400 hover:text-white"
                : "hover:bg-gray-100 text-gray-600 hover:text-black",
            )}
          >
            ×
          </button>
        )}
      </div>

      {/* Content */}
      <div className="p-4 space-y-4">
        {Object.entries(contributions).map(
          ([author, authorData]: [string, any]) => (
            <div key={author} className="space-y-2">
              {/* Author Header */}
              <div className="flex justify-between items-center">
                <span className="font-medium">{author}</span>
                <span
                  className={cn(
                    "text-sm",
                    theme === "dark" ? "text-gray-400" : "text-gray-600",
                  )}
                >
                  {authorData?.count || 0} commits
                </span>
              </div>

              {/* Commits List */}
              <ul className="space-y-0">
                {authorData?.commits?.map((commit: any) => (
                  <li
                    key={commit.hash}
                    className={cn(
                      "flex gap-2 py-2 border-b last:border-0",
                      theme === "dark" ? "border-gray-800" : "border-gray-100",
                    )}
                  >
                    <code
                      className={cn(
                        "text-xs flex-shrink-0 font-mono",
                        theme === "dark" ? "text-blue-400" : "text-blue-600",
                      )}
                    >
                      {commit.hash.slice(0, 7)}
                    </code>
                    <span
                      className={cn(
                        "text-sm",
                        theme === "dark" ? "text-gray-300" : "text-gray-900",
                      )}
                    >
                      {commit.message}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ),
        )}
      </div>
    </div>
  );
}
