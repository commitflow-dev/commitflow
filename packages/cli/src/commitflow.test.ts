/**
 * Unit tests for commitflow CLI
 * Testing single tool that does one thing well
 */

import { describe, it, expect } from 'vitest';

// Core pure functions from commitflow
function timestampToDate(ts: number): string {
  return new Date(ts * 1000).toISOString().split('T')[0];
}

function parseLine(line: string): object | null {
  try {
    const parts = line.split('|');
    if (parts.length < 5) return null;

    const [hash, author, email, timestamp, message] = parts;
    if (!hash || !author || !email || !timestamp) return null;

    const ts = parseInt(timestamp, 10);
    if (isNaN(ts)) return null;

    return {
      hash,
      author,
      email,
      timestamp: ts,
      message,
    };
  } catch {
    return null;
  }
}

function aggregate(commits: any[], repo: string) {
  const contributions: Record<string, Record<string, { count: number; commits: any[] }>> = {};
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

// Mock git log output
const mockGitLogOutput = [
  'abc123def456|Linus Torvalds|linus@example.com|1735100000|Fix: kernel panic',
  'def456ghi789|Bill Gates|bill@example.com|1735100100|Add: Windows support',
  'ghi789jkl012|Linus Torvalds|linus@example.com|1735100200|Refactor: git log parser',
  'jkl012mno345|Steve Jobs|steve@example.com|1735100300|Fix: memory leak',
].join('\n');

describe('commitflow - Single Tool', () => {
  describe('timestampToDate - Pure Function', () => {
    it('should convert timestamp to YYYY-MM-DD format', () => {
      const result = timestampToDate(1735689600);
      expect(result).toBe('2025-01-01');
    });

    it('should be deterministic', () => {
      const ts = 1735689600;
      const result1 = timestampToDate(ts);
      const result2 = timestampToDate(ts);
      expect(result1).toBe(result2);
    });
  });

  describe('parseLine - Pure Function', () => {
    it('should parse valid git log line correctly', () => {
      const result = parseLine('abc123|Linus|linus@example.com|1735100000|Fix: bug');

      expect(result).toEqual({
        hash: 'abc123',
        author: 'Linus',
        email: 'linus@example.com',
        timestamp: 1735100000,
        message: 'Fix: bug',
      });
    });

    it('should return null for malformed lines', () => {
      const result = parseLine('invalid line');
      expect(result).toBeNull();
    });

    it('should return null for empty string', () => {
      const result = parseLine('');
      expect(result).toBeNull();
    });

    it('should parse multiple lines consistently', () => {
      const lines = mockGitLogOutput.split('\n');
      const results = lines.map(line => parseLine(line)).filter(Boolean);

      expect(results).toHaveLength(4);
      expect(results[0]).toMatchObject({
        hash: 'abc123def456',
        author: 'Linus Torvalds',
        timestamp: 1735100000,
      });
    });
  });

  describe('aggregate - Pure Function', () => {
    const mockCommits = [
      {
        hash: 'abc123',
        author: 'Linus',
        email: 'linus@example.com',
        timestamp: 1735689600,
        message: 'Fix: kernel panic',
      },
      {
        hash: 'def456',
        author: 'Bill',
        email: 'bill@example.com',
        timestamp: 1735689600,
        message: 'Add: feature',
      },
      {
        hash: 'ghi789',
        author: 'Linus',
        email: 'linus@example.com',
        timestamp: 1735776000,
        message: 'Refactor: code',
      },
    ];

    it('should aggregate commits by date and author', () => {
      const result = aggregate(mockCommits, '/test/repo');

      expect(result.contributions['2025-01-01']).toBeDefined();
      expect(result.contributions['2025-01-01']['Linus']).toBeDefined();
      expect(result.contributions['2025-01-01']['Linus'].count).toBe(1);
      expect(result.contributions['2025-01-01']['Bill'].count).toBe(1);
    });

    it('should include metadata', () => {
      const result = aggregate(mockCommits, '/test/repo');

      expect(result.metadata.totalCommits).toBe(3);
      expect(result.metadata.totalAuthors).toBe(2);
    });

    it('should handle empty commits array', () => {
      const result = aggregate([], '/test/repo');

      expect(result.contributions).toEqual({});
      expect(result.authors).toEqual([]);
      expect(result.metadata.totalCommits).toBe(0);
    });
  });

  describe('Integration - Full Pipeline', () => {
    it('should parse and aggregate in one flow', () => {
      // Simulate the full commitflow workflow
      const lines = mockGitLogOutput.split('\n');
      const commits = lines
        .map(line => parseLine(line))
        .filter(Boolean) as any[];

      const result = aggregate(commits, '/test/repo');

      expect(result.metadata.totalCommits).toBe(4);
      expect(result.authors).toContain('Linus Torvalds');
      expect(result.authors).toContain('Bill Gates');
      expect(result.authors).toContain('Steve Jobs');
    });

    it('should be pure - no side effects', () => {
      const commits = [
        { hash: 'abc', author: 'Test', email: 'test@test.com', timestamp: 1735689600, message: 'Test' },
      ];

      const original = JSON.parse(JSON.stringify(commits));
      aggregate(commits, '/test/repo');

      expect(commits).toEqual(original);
    });
  });

  describe('Edge Cases', () => {
    it('should handle multiple commits from same author on same day', () => {
      const commits = [
        { hash: 'abc1', author: 'Linus', email: 'linus@test.com', timestamp: 1735689600, message: 'C1' },
        { hash: 'abc2', author: 'Linus', email: 'linus@test.com', timestamp: 1735689700, message: 'C2' },
        { hash: 'abc3', author: 'Linus', email: 'linus@test.com', timestamp: 1735689800, message: 'C3' },
      ];

      const result = aggregate(commits, '/test/repo');

      expect(result.contributions['2025-01-01']['Linus'].count).toBe(3);
    });
  });
});
