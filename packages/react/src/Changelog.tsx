/**
 * Changelog - Product release notes component
 *
 * Steve Jobs design philosophy:
 * - Extreme simplicity
 * - Abundant whitespace (60%+)
 * - Focus on content, not decoration
 * - Subtle animations
 */

import { useMemo, useState, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import {
  Sparkles,
  Users,
  FileText,
  Plus,
  Minus,
  AlertTriangle,
  Sun,
  Moon,
} from "lucide-react";

export interface ChangelogWeek {
  startDate: string;
  endDate: string;
  summary: string;
  stats: {
    commitsCount: number;
    contributorsCount: number;
    filesChangedCount: number;
    additions: number;
    deletions: number;
  };
  commits: string[];
}

export interface ChangelogData {
  metadata: {
    generatedAt: number;
    weeksCount: number;
    totalCommits: number;
    dateRange: {
      start: number;
      end: number;
    };
  };
  weeks: ChangelogWeek[];
  prompt: string;
}

export interface ChangelogProps {
  data: ChangelogData;
  theme?: "light" | "dark";
}

/**
 * Format date for display
 */
function formatDateRange(startDate: string, endDate: string): string {
  const start = new Date(startDate);
  const end = new Date(endDate);

  const month = start.toLocaleString("default", { month: "short" });
  const year = start.getFullYear();

  // If same month, show "Jan 2025"
  if (start.getMonth() === end.getMonth()) {
    return `${month} ${year}`;
  }

  // Cross month, show "Jan - Feb 2025"
  return `${month} - ${end.toLocaleString("default", { month: "short" })} ${year}`;
}

/**
 * Format number with K suffix
 */
function formatNumber(num: number): string {
  if (num >= 1000) {
    return (num / 1000).toFixed(1).replace(/\.0$/, "") + "K";
  }
  return num.toString();
}

/**
 * Stat pill component
 */
function StatPill({
  icon: Icon,
  label,
  value,
  theme,
}: {
  icon: typeof Sparkles;
  label: string;
  value: number;
  theme: "light" | "dark";
}) {
  const bgColor = theme === "dark" ? "bg-gray-800/50" : "bg-gray-100/80";
  const textColor = theme === "dark" ? "text-gray-300" : "text-gray-600";

  return (
    <div
      className={`inline-flex items-center gap-2 px-4 py-2 rounded-full ${bgColor} ${textColor} text-sm backdrop-blur-sm transition-all duration-300 hover:scale-105`}
    >
      <Icon className="w-4 h-4" strokeWidth={2} />
      <span className="font-medium">{formatNumber(value)}</span>
      <span className="opacity-60">{label}</span>
    </div>
  );
}

/**
 * Week card component
 */
function WeekCard({
  week,
  index,
  theme,
}: {
  week: ChangelogWeek;
  index: number;
  theme: "light" | "dark";
}) {
  const isEven = index % 2 === 0;

  const cardBg =
    theme === "dark"
      ? "bg-gray-900/50 border-gray-800"
      : "bg-white/80 border-gray-200";
  const dateColor = theme === "dark" ? "text-gray-400" : "text-gray-500";
  const summaryColor = theme === "dark" ? "text-gray-100" : "text-gray-900";

  return (
    <div
      className={`group relative p-8 sm:p-10 rounded-2xl border ${cardBg} backdrop-blur-xl transition-all duration-500 hover:shadow-2xl hover:scale-[1.02] ${
        isEven ? "animate-fade-in-left" : "animate-fade-in-right"
      }`}
      style={{
        animationDelay: `${index * 100}ms`,
        animationFillMode: "both",
      }}
    >
      {/* Date badge */}
      <div className="flex items-center justify-between mb-6">
        <div
          className={`text-xs font-semibold tracking-wider uppercase ${dateColor} opacity-70`}
        >
          {formatDateRange(week.startDate, week.endDate)}
        </div>
        <div
          className={`text-xs ${dateColor} opacity-50`}
        >{`${week.stats.commitsCount} commits`}</div>
      </div>

      {/* Summary - The hero */}
      <div
        className={`text-xl sm:text-2xl font-semibold leading-relaxed mb-8 ${summaryColor} prose dark:prose-invert max-w-none`}
      >
        <ReactMarkdown>{week.summary}</ReactMarkdown>
      </div>

      {/* Stats pills - minimal, organized */}
      <div className="flex flex-wrap gap-3">
        <StatPill
          icon={Sparkles}
          label="updates"
          value={week.stats.commitsCount}
          theme={theme}
        />
        <StatPill
          icon={Users}
          label="contributors"
          value={week.stats.contributorsCount}
          theme={theme}
        />
        <StatPill
          icon={FileText}
          label="files"
          value={week.stats.filesChangedCount}
          theme={theme}
        />
        <StatPill
          icon={Plus}
          label="added"
          value={week.stats.additions}
          theme={theme}
        />
        <StatPill
          icon={Minus}
          label="removed"
          value={week.stats.deletions}
          theme={theme}
        />
      </div>

      {/* Subtle hover indicator */}
      <div
        className={`absolute top-4 right-4 w-2 h-2 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300`}
      />
    </div>
  );
}

/**
 * Changelog component
 */
export function Changelog({ data, theme = "light" }: ChangelogProps) {
  // Sort weeks by date (newest first)
  const sortedWeeks = useMemo(() => {
    return [...data.weeks].sort((a, b) =>
      b.startDate.localeCompare(a.startDate),
    );
  }, [data.weeks]);

  const bgGradient =
    theme === "dark"
      ? "from-gray-950 via-gray-900 to-gray-950"
      : "from-gray-50 via-white to-gray-50";
  const textColor = theme === "dark" ? "text-gray-100" : "text-gray-900";
  const subtitleColor = theme === "dark" ? "text-gray-400" : "text-gray-500";

  return (
    <div
      className={`min-h-screen bg-gradient-to-b ${bgGradient} transition-colors duration-500`}
    >
      {/* Hero Section - Essence Only */}
      <div className="max-w-4xl mx-auto px-6 pt-24 pb-20">
        <div className="text-center animate-fade-in">
          {/* Title - Clean, Bold */}
          <h1
            className={`text-5xl sm:text-7xl font-semibold tracking-tight mb-6 ${textColor} bg-gradient-to-r ${
              theme === "dark"
                ? "from-gray-100 via-gray-200 to-gray-100"
                : "from-gray-900 via-gray-700 to-gray-900"
            } bg-clip-text text-transparent`}
          >
            What's New
          </h1>

          {/* Subtitle - Contextual */}
          <p
            className={`text-lg sm:text-xl ${subtitleColor} max-w-2xl mx-auto leading-relaxed`}
          >
            {data.metadata.weeksCount} weeks of improvements •{" "}
            {formatNumber(data.metadata.totalCommits)} updates total
          </p>
        </div>
      </div>

      {/* Timeline - The Content */}
      <div className="max-w-4xl mx-auto px-6 pb-32">
        <div className="space-y-6">
          {sortedWeeks.map((week, index) => (
            <WeekCard
              key={week.startDate}
              week={week}
              index={index}
              theme={theme}
            />
          ))}
        </div>
      </div>

      {/* Footer - Minimal */}
      <div className="fixed bottom-0 left-0 right-0 backdrop-blur-xl border-t border-gray-200 dark:border-gray-800 bg-white/80 dark:bg-gray-950/80">
        <div className="max-w-4xl mx-auto px-6 h-12 flex items-center justify-between text-xs text-gray-400">
          <span>Generated by CommitFlow</span>
          <span>
            {new Date(data.metadata.generatedAt * 1000).toLocaleDateString()}
          </span>
        </div>
      </div>

      {/* Animation styles */}
      <style>{`
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes fade-in-left {
          from { opacity: 0; transform: translateX(-30px); }
          to { opacity: 1; transform: translateX(0); }
        }

        @keyframes fade-in-right {
          from { opacity: 0; transform: translateX(30px); }
          to { opacity: 1; transform: translateX(0); }
        }

        .animate-fade-in {
          animation: fade-in 0.6s ease-out;
        }

        .animate-fade-in-left {
          animation: fade-in-left 0.6s ease-out;
        }

        .animate-fade-in-right {
          animation: fade-in-right 0.6s ease-out;
        }
      `}</style>
    </div>
  );
}

/**
 * Standalone changelog page component
 */
export function ChangelogPage() {
  const [data, setData] = useState<ChangelogData | null>(null);
  const [loading, setLoading] = useState(true);
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    // Auto-detect system preference
    const prefersDark = window.matchMedia(
      "(prefers-color-scheme: dark)",
    ).matches;
    setDarkMode(prefersDark);

    // Load changelog data
    let INITIAL_DATA: ChangelogData | null = null;

    try {
      if (
        typeof window !== "undefined" &&
        (window as any).__COMMITFLOW_CHANGELOG__
      ) {
        INITIAL_DATA = (window as any).__COMMITFLOW_CHANGELOG__;
      }
    } catch (e) {
      console.warn("Failed to parse changelog data", e);
    }

    if (INITIAL_DATA) {
      setData(INITIAL_DATA);
      setLoading(false);
    } else {
      fetch("/changelog.json")
        .then((res) => {
          if (!res.ok) throw new Error("Failed to load changelog.json");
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
    if (darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [darkMode]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white dark:bg-gray-950">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-white dark:bg-gray-950">
        <div className="text-center max-w-md">
          <div className="flex justify-center mb-4">
            <AlertTriangle className="w-12 h-12 text-yellow-500" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">
            Changelog data not found
          </h2>
          <p className="text-gray-500 dark:text-gray-400">
            Generate it first:{" "}
            <code className="px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded">
              commitflow changelog
            </code>
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Changelog data={data} theme={darkMode ? "dark" : "light"} />
      {/* Theme toggle */}
      <button
        onClick={() => setDarkMode(!darkMode)}
        className="fixed top-6 right-6 p-3 rounded-full bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border border-gray-200 dark:border-gray-800 hover:scale-110 transition-all duration-300 shadow-lg z-50"
        aria-label="Toggle theme"
      >
        {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
      </button>
    </>
  );
}
