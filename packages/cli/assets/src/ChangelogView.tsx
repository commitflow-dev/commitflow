/**
 * ChangelogView - CLI-specific changelog page with hero, timeline, and data normalization
 */

import { useMemo } from "react";
import { WeekCard } from "@commitflow/react";
import type { WeekStats } from "@commitflow/react";

// ============================================================================
// Raw data types (from changelog.json)
// ============================================================================

interface RawChangelogWeek {
  startDate: string;
  endDate: string;
  summary: string;
  stats: WeekStats;
  commits: string[];
}

interface RawChangelogMetadata {
  generatedAt: number;
  weeksCount: number;
  totalCommits: number;
  dateRange?: {
    start: number;
    end: number;
  };
}

export interface RawChangelogData {
  metadata: RawChangelogMetadata;
  weeks: RawChangelogWeek[];
}

// ============================================================================
// Normalized types for display
// ============================================================================

interface ChangelogWeek {
  dateRange: string;
  summary: string;
  stats: WeekStats;
  commits: string[];
}

interface ChangelogMetadata {
  generatedDate: string;
  weeksCount: number;
  totalCommits: number;
}

interface ChangelogData {
  metadata: ChangelogMetadata;
  weeks: ChangelogWeek[];
}

// ============================================================================
// Utility functions
// ============================================================================

function formatNumber(num: number): string {
  if (num >= 1000) {
    return (num / 1000).toFixed(1).replace(/\.0$/, "") + "K";
  }
  return num.toString();
}

function formatDateRange(startDate: string, endDate: string): string {
  const start = new Date(startDate);
  const end = new Date(endDate);

  const startMonth = start.toLocaleString("default", { month: "short" });
  const endMonth = end.toLocaleString("default", { month: "short" });
  const year = start.getFullYear();

  if (start.getMonth() === end.getMonth()) {
    return `${startMonth} ${year}`;
  }
  return `${startMonth} - ${endMonth} ${year}`;
}

export function normalizeChangelogData(raw: RawChangelogData): ChangelogData {
  return {
    metadata: {
      generatedDate: new Date(
        raw.metadata.generatedAt * 1000,
      ).toLocaleDateString(),
      weeksCount: raw.metadata.weeksCount,
      totalCommits: raw.metadata.totalCommits,
    },
    weeks: raw.weeks.map((week) => ({
      dateRange: formatDateRange(week.startDate, week.endDate),
      summary: week.summary,
      stats: week.stats,
      commits: week.commits,
    })),
  };
}

// ============================================================================
// Components
// ============================================================================

function ChangelogHero({
  weeksCount,
  totalCommits,
}: {
  weeksCount: number;
  totalCommits: number;
}) {
  return (
    <div className="max-w-4xl mx-auto px-6 pt-24 pb-20">
      <div className="text-center">
        <h1 className="text-5xl sm:text-7xl font-semibold tracking-tight mb-6 bg-gradient-to-r from-gray-900 to-gray-600 dark:from-gray-100 dark:to-gray-400 bg-clip-text text-transparent">
          What's New
        </h1>
        <p className="text-lg sm:text-xl text-gray-500 dark:text-gray-400 max-w-2xl mx-auto leading-relaxed">
          {weeksCount} weeks of improvements • {formatNumber(totalCommits)}{" "}
          updates total
        </p>
      </div>
    </div>
  );
}

function ChangelogTimeline({
  weeks,
  generatedDate,
}: {
  weeks: ChangelogWeek[];
  generatedDate: string;
}) {
  return (
    <div className="max-w-4xl mx-auto px-6 pb-32">
      <div className="space-y-6">
        {weeks.map((week) => (
          <WeekCard
            key={week.dateRange}
            dateRange={week.dateRange}
            summary={week.summary}
            stats={week.stats}
            generatedDate={generatedDate}
          />
        ))}
      </div>
    </div>
  );
}

export function ChangelogView({ data }: { data: ChangelogData }) {
  const sortedWeeks = useMemo(() => {
    return [...data.weeks].sort((a, b) =>
      b.dateRange.localeCompare(a.dateRange),
    );
  }, [data.weeks]);

  return (
    <div className="min-h-screen bg-white dark:bg-gray-950">
      <ChangelogHero
        weeksCount={data.metadata.weeksCount}
        totalCommits={data.metadata.totalCommits}
      />
      <ChangelogTimeline
        weeks={sortedWeeks}
        generatedDate={data.metadata.generatedDate}
      />
    </div>
  );
}
