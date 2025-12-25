import { useState, useEffect } from "react";
import { CommitFlow } from "@commitflow/react";
import type { ContributionData } from "@commitflow/shared";

// Read from environment variable (injected by CLI)
const INITIAL_DATA = import.meta.env.VITE_STATS_DATA
  ? (JSON.parse(import.meta.env.VITE_STATS_DATA) as ContributionData)
  : null;

function App() {
  const [data] = useState<ContributionData | null>(INITIAL_DATA);
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    // Auto-detect system preference
    const prefersDark = window.matchMedia(
      "(prefers-color-scheme: dark)",
    ).matches;
    setDarkMode(prefersDark);
  }, []);

  useEffect(() => {
    // Apply dark mode to document
    if (darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [darkMode]);

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center max-w-md animate-fade-in">
          <div className="text-6xl mb-4">⚠️</div>
          <h1 className="text-2xl font-semibold mb-2">No Data Found</h1>
          <p className="text-gray-500 dark:text-gray-400 mb-6">
            No stats data available
          </p>
          <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 text-left text-sm">
            <p className="font-medium mb-2">Generate stats first:</p>
            <code className="block bg-gray-100 dark:bg-gray-800 p-3 rounded text-xs overflow-x-auto">
              commitflow --since "30 days ago" {">"} stats.json
            </code>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white dark:bg-gray-950 transition-colors duration-300">
      {/* Header - Minimal */}
      <header className="fixed top-0 left-0 right-0 z-10 bg-white/80 dark:bg-gray-950/80 backdrop-blur-xl border-b border-gray-100 dark:border-gray-800">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg" />
            <h1 className="text-xl font-semibold tracking-tight">CommitFlow</h1>
          </div>

          <div className="flex items-center gap-4">
            {data && (
              <div className="hidden sm:flex items-center gap-6 text-sm text-gray-500 dark:text-gray-400">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 bg-green-500 rounded-full" />
                  {data.metadata?.totalCommits?.toLocaleString() || 0} commits
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 bg-blue-500 rounded-full" />
                  {data.metadata?.totalAuthors?.toLocaleString() || 0} authors
                </span>
              </div>
            )}

            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              aria-label="Toggle theme"
            >
              {darkMode ? "☀️" : "🌙"}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="pt-24 pb-16 px-6">
        <div className="max-w-7xl mx-auto">
          {/* Hero Section - Essential Only */}
          <div className="text-center mb-16 animate-fade-in">
            <h2 className="text-4xl sm:text-5xl font-semibold tracking-tight mb-4 bg-gradient-to-r from-gray-900 to-gray-600 dark:from-gray-100 dark:to-gray-400 bg-clip-text text-transparent">
              Your Code, Visualized
            </h2>
            <p className="text-lg text-gray-500 dark:text-gray-400 max-w-2xl mx-auto">
              {data?.metadata?.totalFiles || 0} files changed by{" "}
              {data?.authors?.length || 0} contributors
            </p>
          </div>

          {/* Visualization */}
          {data && (
            <div className="animate-slide-up">
              <CommitFlow data={data} theme={darkMode ? "dark" : "light"} />
            </div>
          )}
        </div>
      </main>

      {/* Footer - Minimal */}
      <footer className="fixed bottom-0 left-0 right-0 bg-white/80 dark:bg-gray-950/80 backdrop-blur-xl border-t border-gray-100 dark:border-gray-800">
        <div className="max-w-7xl mx-auto px-6 h-12 flex items-center justify-between text-xs text-gray-400">
          <span>Scroll to explore</span>
          <span>
            Generated{" "}
            {data?.metadata?.generatedAt
              ? new Date(data.metadata.generatedAt * 1000).toLocaleDateString()
              : ""}
          </span>
        </div>
      </footer>
    </div>
  );
}

export default App;
