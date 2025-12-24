/**
 * Core data structures for commitflow
 * Following Unix Philosophy: simple, composable, text-based
 */

/**
 * Raw commit record with file statistics
 * Output from git log parser
 */
export interface GitCommit {
  hash: string;
  author: string;
  email: string;
  timestamp: number; // Unix timestamp
  message: string;
  additions?: number; // Lines added
  deletions?: number; // Lines deleted
  files?: string[]; // Files changed
}

/**
 * Daily contributions per author with file statistics
 */
export interface DailyContributions {
  count: number;
  commits: GitCommit[];
  additions: number; // Total lines added by this author on this day
  deletions: number; // Total lines deleted by this author on this day
  files: string[]; // Unique files changed by this author on this day
}

/**
 * Aggregated contribution data with file statistics
 * Output from aggregator
 */
export interface ContributionData {
  repo: string;
  dateRange: {
    start: number; // Unix timestamp
    end: number;
  };
  contributions: Record<string, Record<string, DailyContributions>>;
  authors: string[];
  metadata?: {
    totalCommits: number;
    totalAuthors: number;
    totalAdditions: number; // Total lines added in date range
    totalDeletions: number; // Total lines deleted in date range
    totalFiles: number; // Unique files changed in date range
    generatedAt: number;
  };
}
