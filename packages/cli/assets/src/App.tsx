import { useState, useEffect } from "react";
import { CommitFlow } from "@commitflow/react";
import { Sun, Moon } from "lucide-react";
import type { ContributionData } from "@commitflow/shared";
import {
  ChangelogView,
  normalizeChangelogData,
  type RawChangelogData,
} from "./ChangelogView";

// Extend window type for injected data
declare global {
  interface Window {
    __COMMITFLOW_DATA__?: ContributionData;
    __COMMITFLOW_CHANGELOG__?: RawChangelogData;
  }
}

// Read from injected window variable (preferred) or environment variable
let INITIAL_DATA: ContributionData | null = null;
try {
  // First try window.__COMMITFLOW_DATA__ (injected by CLI into HTML)
  if (typeof window !== "undefined" && window.__COMMITFLOW_DATA__) {
    INITIAL_DATA = window.__COMMITFLOW_DATA__;
  }
  // Fallback to VITE_STATS_DATA env var (build-time)
  else if (import.meta.env.VITE_STATS_DATA) {
    INITIAL_DATA = JSON.parse(
      import.meta.env.VITE_STATS_DATA,
    ) as ContributionData;
  }
} catch (e) {
  console.warn("Failed to parse stats data", e);
}

// Read changelog data from injected window variable and normalize it
let INITIAL_CHANGELOG: ReturnType<typeof normalizeChangelogData> | null = null;
try {
  if (typeof window !== "undefined" && window.__COMMITFLOW_CHANGELOG__) {
    INITIAL_CHANGELOG = normalizeChangelogData(window.__COMMITFLOW_CHANGELOG__);
  }
} catch (e) {
  console.warn("Failed to parse changelog data", e);
}

type ViewMode = "stats" | "changelog";

function App() {
  const [data, setData] = useState<ContributionData | null>(INITIAL_DATA);
  const [changelogData, setChangelogData] = useState<typeof INITIAL_CHANGELOG>(
    INITIAL_CHANGELOG,
  );
  const [loading, setLoading] = useState(!INITIAL_DATA);
  const [darkMode, setDarkMode] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>(
    INITIAL_CHANGELOG ? "changelog" : "stats",
  );

  useEffect(() => {
    // If no initial data, try to fetch from stats.json as last resort
    if (!data) {
      setLoading(true);
      fetch("/stats.json")
        .then((res) => {
          if (!res.ok) throw new Error("Failed to load stats.json");
          return res.json();
        })
        .then((jsonData) => {
          setData(jsonData);
          setLoading(false);
        })
        .catch((err) => {
          console.error(err);
          setLoading(false);
        });
    }
  }, []);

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

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-white dark:bg-gray-950">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // Check if both data sources are available
  const hasBothViews = data && changelogData;
  const currentTheme = darkMode ? "dark" : "light";

  // Render Changelog standalone (when only changelog is available)
  if (changelogData && !data) {
    return (
      <>
        <ChangelogView data={changelogData} />
        <button
          onClick={() => setDarkMode(!darkMode)}
          className="fixed top-6 right-6 p-3 rounded-full bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border border-gray-200 dark:border-gray-800 hover:scale-110 transition-all duration-300 shadow-lg z-50"
          aria-label="Toggle theme"
        >
          {darkMode ? (
            <Sun className="w-5 h-5" />
          ) : (
            <Moon className="w-5 h-5" />
          )}
        </button>
      </>
    );
  }

  // Render main UI with optional view switcher
  return (
    <div className="min-h-screen bg-white dark:bg-gray-950 transition-colors duration-300">
      {/* Header - Minimal */}
      <header className="fixed top-0 left-0 right-0 z-10 bg-white/80 dark:bg-gray-950/80 backdrop-blur-xl border-b border-gray-100 dark:border-gray-800">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg" />
            <h1 className="text-xl font-semibold tracking-tight">CommitFlow</h1>

            {/* View Switcher - Only show when both views are available */}
            {hasBothViews && (
              <div className="ml-8 flex items-center gap-4 bg-gray-100 dark:bg-gray-800/50 rounded-full p-1">
                <button
                  onClick={() => setViewMode("stats")}
                  className={`relative px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-300 ${
                    viewMode === "stats"
                      ? "text-gray-900 dark:text-gray-100"
                      : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
                  }`}
                  aria-label="View stats"
                >
                  CommitFlow
                  {viewMode === "stats" && (
                    <div
                      className="absolute inset-0 bg-white dark:bg-gray-700 rounded-full shadow-sm transition-all duration-300"
                      style={{ zIndex: -1 }}
                    />
                  )}
                </button>
                <button
                  onClick={() => setViewMode("changelog")}
                  className={`relative px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-300 ${
                    viewMode === "changelog"
                      ? "text-gray-900 dark:text-gray-100"
                      : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
                  }`}
                  aria-label="View changelog"
                >
                  What's New
                  {viewMode === "changelog" && (
                    <div
                      className="absolute inset-0 bg-white dark:bg-gray-700 rounded-full shadow-sm transition-all duration-300"
                      style={{ zIndex: -1 }}
                    />
                  )}
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-4">
            {data && viewMode === "stats" && (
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

            {changelogData && viewMode === "changelog" && (
              <div className="hidden sm:flex items-center gap-6 text-sm text-gray-500 dark:text-gray-400">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 bg-purple-500 rounded-full" />
                  {changelogData.metadata.weeksCount} weeks
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 bg-blue-500 rounded-full" />
                  {changelogData.metadata.totalCommits.toLocaleString()} updates
                </span>
              </div>
            )}

            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              aria-label="Toggle theme"
            >
              {darkMode ? (
                <Sun className="w-5 h-5" />
              ) : (
                <Moon className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="pt-24 pb-16 px-6">
        {/* Changelog View */}
        {viewMode === "changelog" && changelogData ? (
          <div className="max-w-4xl mx-auto">
            <div className="animate-fade-in">
              <ChangelogView data={changelogData} />
            </div>
          </div>
        ) : null}

        {/* Stats View */}
        {viewMode === "stats" ? (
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
                <CommitFlow data={data} theme={currentTheme} />
              </div>
            )}
          </div>
        ) : null}
      </main>

      {/* Footer - Minimal */}
      <footer className="fixed bottom-0 left-0 right-0 bg-white/80 dark:bg-gray-950/80 backdrop-blur-xl border-t border-gray-100 dark:border-gray-800">
        <div className="max-w-7xl mx-auto px-6 h-12 flex items-center justify-between text-xs text-gray-400">
          <span>
            {viewMode === "stats"
              ? "Scroll to explore"
              : "Generated by CommitFlow"}
          </span>
          <span>
            Generated{" "}
            {viewMode === "stats"
              ? data?.metadata?.generatedAt
                ? new Date(
                    data.metadata.generatedAt * 1000,
                  ).toLocaleDateString()
                : ""
              : changelogData?.metadata?.generatedAt
                ? new Date(
                    changelogData.metadata.generatedAt * 1000,
                  ).toLocaleDateString()
                : ""}
          </span>
        </div>
      </footer>
    </div>
  );
}

export default App;
