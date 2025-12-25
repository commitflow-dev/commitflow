#!/usr/bin/env node
/**
 * commitflow-aggregate - Aggregate commits into statistics
 *
 * Unix Philosophy:
 * - Read JSON Lines from stdin
 * - Write aggregated JSON to stdout
 * - Pure function, no side effects
 */

import { createInterface } from 'readline';

interface GitCommit {
  hash: string;
  author: string;
  timestamp: number;
}

interface ContributionData {
  repo: string;
  dateRange: {
    start: number;
    end: number;
  };
  contributions: Record<string, Record<string, { count: number; commits: GitCommit[] }>>;
  authors: string[];
  metadata: {
    totalCommits: number;
    totalAuthors: number;
    generatedAt: number;
  };
}

export function timestampToDate(ts: number): string {
  return new Date(ts * 1000).toISOString().split('T')[0];
}

export function aggregate(commits: GitCommit[], repo: string): ContributionData {
  const contributions: Record<string, Record<string, { count: number; commits: GitCommit[] }>> = {};
  const authors = new Set<string>();
  let minTime = Infinity;
  let maxTime = -Infinity;

  for (const commit of commits) {
    const date = timestampToDate(commit.timestamp);
    const author = commit.author;

    if (!contributions[date]) {
      contributions[date] = {};
    }
    if (!contributions[date][author]) {
      contributions[date][author] = { count: 0, commits: [] };
    }

    contributions[date][author].count++;
    contributions[date][author].commits.push(commit);
    authors.add(author);

    minTime = Math.min(minTime, commit.timestamp);
    maxTime = Math.max(maxTime, commit.timestamp);
  }

  return {
    repo,
    dateRange: {
      start: minTime === Infinity ? 0 : minTime,
      end: maxTime === -Infinity ? 0 : maxTime,
    },
    contributions,
    authors: Array.from(authors).sort(),
    metadata: {
      totalCommits: commits.length,
      totalAuthors: authors.size,
      generatedAt: Math.floor(Date.now() / 1000),
    },
  };
}

async function main() {
  const rl = createInterface({
    input: process.stdin,
    crlfDelay: Infinity,
  });

  const commits: GitCommit[] = [];

  for await (const line of rl) {
    if (!line.trim()) continue;
    try {
      const commit = JSON.parse(line) as GitCommit;
      commits.push(commit);
    } catch {
      // Silent skip invalid JSON
    }
  }

  const repo = process.cwd();
  const data = aggregate(commits, repo);

  console.log(JSON.stringify(data, null, 2)); // stdout ONLY
}

main().catch((error) => {
  console.error(`commitflow-aggregate: ${error}`); // stderr ONLY
  process.exit(1);
});
