import { useState, useEffect } from "react";
import { CommitFlow } from "@commitflow/react";
import type { ContributionData } from "@commitflow/shared";

// Extend window type for injected data
declare global {
  interface Window {
    __COMMITFLOW_DATA__?: ContributionData;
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
    INITIAL_DATA = JSON.parse(import.meta.env.VITE_STATS_DATA) as ContributionData;
  }
} catch (e) {
  console.warn("Failed to parse stats data", e);
}

function App() {
  const [data, setData] = useState<ContributionData | null>(INITIAL_DATA);
  const [loading, setLoading] = useState(!INITIAL_DATA);
  const [darkMode, setDarkMode] = useState(false);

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
