/**
 * Changelog - WeekCard components for displaying release notes
 *
 * Design philosophy:
 * - Extreme simplicity
 * - Abundant whitespace
 * - Focus on content, not decoration
 */

import ReactMarkdown from "react-markdown";
import { Sparkles, Users, FileText, Plus, Minus, Github } from "lucide-react";

// ============================================================================
// Types - All dates are pre-formatted strings (no implicit conversions)
// ============================================================================

export interface WeekStats {
  commitsCount: number;
  contributorsCount: number;
  filesChangedCount: number;
  additions: number;
  deletions: number;
}

// ============================================================================
// Pure utility functions
// ============================================================================

function formatNumber(num: number): string {
  if (num >= 1000) {
    return (num / 1000).toFixed(1).replace(/\.0$/, "") + "K";
  }
  return num.toString();
}

// ============================================================================
// Atomic components - Single responsibility, flat props
// ============================================================================

function StatPill({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Sparkles;
  label: string;
  value: number;
}) {
  return (
    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-secondary text-secondary-foreground text-sm backdrop-blur-sm">
      <Icon className="w-4 h-4" strokeWidth={2} />
      <span className="font-medium">{formatNumber(value)}</span>
      <span className="opacity-60">{label}</span>
    </div>
  );
}

export function WeekCardHeader({
  dateRange,
  commitsCount,
}: {
  dateRange: string;
  commitsCount: number;
}) {
  return (
    <div className="flex items-center justify-between mb-6">
      <div className="text-xs font-semibold tracking-wider uppercase text-muted-foreground opacity-70">
        {dateRange}
      </div>
      <div className="text-xs text-muted-foreground opacity-50">
        {commitsCount} commits
      </div>
    </div>
  );
}

export function WeekCardSummary({ summary }: { summary: string }) {
  return (
    <div className="text-xl sm:text-2xl font-semibold leading-relaxed mb-8 prose max-w-none">
      <ReactMarkdown>{summary}</ReactMarkdown>
    </div>
  );
}

export function WeekCardStats({ stats }: { stats: WeekStats }) {
  return (
    <div className="flex flex-wrap gap-3">
      <StatPill icon={Sparkles} label="updates" value={stats.commitsCount} />
      <StatPill
        icon={Users}
        label="contributors"
        value={stats.contributorsCount}
      />
      <StatPill icon={FileText} label="files" value={stats.filesChangedCount} />
      <StatPill icon={Plus} label="added" value={stats.additions} />
      <StatPill icon={Minus} label="removed" value={stats.deletions} />
    </div>
  );
}

export function WeekCardFooter({ generatedDate }: { generatedDate: string }) {
  return (
    <div className="mt-6 pt-4 border-t border-border">
      <div className="flex items-center justify-between text-xs text-muted-foreground opacity-50">
        <a
          href="https://github.com/commitflow/commitflow"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 hover:text-foreground hover:opacity-100 transition-all"
        >
          <Github className="w-3.5 h-3.5" />
          <span>Verified by CommitFlow</span>
        </a>
        <span>{generatedDate}</span>
      </div>
    </div>
  );
}

// ============================================================================
// Composite WeekCard component
// ============================================================================

export function WeekCard({
  dateRange,
  summary,
  stats,
  generatedDate,
}: {
  dateRange: string;
  summary: string;
  stats: WeekStats;
  generatedDate: string;
}) {
  return (
    <div className="group relative p-8 sm:p-10 rounded-2xl border-card bg-card text-card-foreground backdrop-blur-xl">
      <WeekCardHeader dateRange={dateRange} commitsCount={stats.commitsCount} />
      <WeekCardSummary summary={summary} />
      <WeekCardStats stats={stats} />
      <WeekCardFooter generatedDate={generatedDate} />
      <div className="absolute top-4 right-4 w-2 h-2 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 opacity-0 group-hover:opacity-100" />
    </div>
  );
}
