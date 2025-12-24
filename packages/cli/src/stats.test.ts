/**
 * Unit tests for commitflow CLI
 * Testing file and line change statistics
 */

import { describe, it, expect } from 'vitest';

// Mock git log output with --numstat
const mockGitNumstatOutput = [
  '10\t5\tpackages/cli/src/parse.ts',
  '3\t2\tpackages/cli/src/aggregate.ts',
  '15\t0\tpackages/react/src/Heatmap.tsx',
  '',
  '8\t4\tpackages/cli/src/parse.ts',
  '5\t1\tpackages/shared/src/types.ts',
];

// Mock git log with numstat
const mockGitLogWithNumstat = [
  'abc123|Linus|linus@example.com|1735689600|Add file statistics',
  '10\t5\tpackages/cli/src/parse.ts',
  '3\t2\tpackages/cli/src/aggregate.ts',
  '15\t0\tpackages/react/src/Heatmap.tsx',
  '',
  'def456|Bill|bill@example.com|1735689700|Fix bugs',
  '8\t4\tpackages/cli/src/parse.ts',
  '5\t1\tpackages/shared/src/types.ts',
  '',
];

describe('commitflow - File & Line Statistics', () => {
  describe('parseNumstat - Parse git diff numstat', () => {
    function parseNumstat(lines: string[]): { additions: number; deletions: number; files: string[] } {
      let additions = 0;
      let deletions = 0;
      const files: string[] = [];

      for (const line of lines) {
        if (!line.trim()) continue;

        const parts = line.split('\t');
        if (parts.length >= 3) {
          const added = parseInt(parts[0], 10);
          const deleted = parseInt(parts[1], 10);
          const file = parts[2];

          if (!isNaN(added)) additions += added;
          if (!isNaN(deleted)) deletions += deleted;
          files.push(file);
        }
      }

      return { additions, deletions, files };
    }

    it('should parse numstat correctly', () => {
      const result = parseNumstat([
        '10\t5\tpackages/cli/src/parse.ts',
        '3\t2\tpackages/cli/src/aggregate.ts',
        '15\t0\tpackages/react/src/Heatmap.tsx',
      ]);

      expect(result.additions).toBe(28); // 10 + 3 + 15
      expect(result.deletions).toBe(7);   // 5 + 2 + 0
      expect(result.files).toHaveLength(3);
    });

    it('should skip empty lines', () => {
      const result = parseNumstat([
        '10\t5\tfile.ts',
        '',
        '3\t2\tfile2.ts',
      ]);

      expect(result.additions).toBe(13);
      expect(result.deletions).toBe(7);
      expect(result.files).toHaveLength(2);
    });

    it('should handle binary files (-)', () => {
      const result = parseNumstat([
        '10\t5\tfile.ts',
        '-\t-\tbinary.jpg',
        '3\t2\tfile2.ts',
      ]);

      expect(result.additions).toBe(13); // Only counts valid numbers
      expect(result.deletions).toBe(7);
    });
  });

  describe('parseCommitWithNumstat - Parse commit with file changes', () => {
    interface CommitWithStats {
      hash: string;
      author: string;
      email: string;
      timestamp: number;
      message: string;
      additions: number;
      deletions: number;
      files: string[];
    }

    function parseCommitWithNumstat(lines: string[]): CommitWithStats | null {
      if (lines.length === 0 || !lines[0].includes('|')) return null;

      const [hash, author, email, timestamp, message] = lines[0].split('|');
      const ts = parseInt(timestamp, 10);
      if (isNaN(ts)) return null;

      let additions = 0;
      let deletions = 0;
      const files: string[] = [];

      for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        const parts = line.split('\t');
        if (parts.length >= 3) {
          const added = parseInt(parts[0], 10);
          const deleted = parseInt(parts[1], 10);

          if (!isNaN(added)) additions += added;
          if (!isNaN(deleted)) deletions += deleted;
          files.push(parts[2]);
        }
      }

      return {
        hash,
        author,
        email,
        timestamp: ts,
        message,
        additions,
        deletions,
        files,
      };
    }

    it('should parse commit with file statistics', () => {
      const result = parseCommitWithNumstat([
        'abc123|Linus|linus@example.com|1735689600|Add features',
        '10\t5\tpackages/cli/src/parse.ts',
        '3\t2\tpackages/cli/src/aggregate.ts',
        '',
      ]);

      expect(result).toMatchObject({
        hash: 'abc123',
        author: 'Linus',
        message: 'Add features',
        additions: 13,
        deletions: 7,
        files: ['packages/cli/src/parse.ts', 'packages/cli/src/aggregate.ts'],
      });
    });

    it('should return null for invalid input', () => {
      const result = parseCommitWithNumstat(['invalid line']);
      expect(result).toBeNull();
    });
  });

  describe('aggregateWithStats - Aggregate with file statistics', () => {
    interface CommitWithStats {
      hash: string;
      author: string;
      timestamp: number;
      additions: number;
      deletions: number;
      files: string[];
    }

    function timestampToDate(ts: number): string {
      return new Date(ts * 1000).toISOString().split('T')[0];
    }

    function aggregateWithStats(commits: CommitWithStats[], repo: string) {
      const contributions: Record<string, Record<string, any>> = {};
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
          contributions[date][author] = {
            count: 0,
            commits: [],
            additions: 0,
            deletions: 0,
            files: new Set<string>(),
          };
        }

        const dayAuthor = contributions[date][author];
        dayAuthor.count++;
        dayAuthor.commits.push(commit);
        dayAuthor.additions += commit.additions;
        dayAuthor.deletions += commit.deletions;
        commit.files.forEach(f => dayAuthor.files.add(f));

        authors.add(author);
        minTime = Math.min(minTime, commit.timestamp);
        maxTime = Math.max(maxTime, commit.timestamp);
      }

      // Convert Sets to Arrays for JSON serialization
      for (const date in contributions) {
        for (const author in contributions[date]) {
          contributions[date][author].files = Array.from(contributions[date][author].files);
        }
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
          totalAdditions: commits.reduce((sum, c) => sum + c.additions, 0),
          totalDeletions: commits.reduce((sum, c) => sum + c.deletions, 0),
          totalFiles: new Set(commits.flatMap(c => c.files)).size,
          generatedAt: Math.floor(Date.now() / 1000),
        },
      };
    }

    it('should aggregate file statistics', () => {
      const commits: CommitWithStats[] = [
        {
          hash: 'abc1',
          author: 'Linus',
          timestamp: 1735689600,
          additions: 10,
          deletions: 5,
          files: ['file1.ts', 'file2.ts'],
        },
        {
          hash: 'abc2',
          author: 'Linus',
          timestamp: 1735689700,
          additions: 8,
          deletions: 3,
          files: ['file1.ts', 'file3.ts'],
        },
        {
          hash: 'def1',
          author: 'Bill',
          timestamp: 1735689600,
          additions: 15,
          deletions: 0,
          files: ['file4.ts'],
        },
      ];

      const result = aggregateWithStats(commits, '/test/repo');

      // Linus stats
      expect(result.contributions['2025-01-01']['Linus'].additions).toBe(18); // 10 + 8
      expect(result.contributions['2025-01-01']['Linus'].deletions).toBe(8);   // 5 + 3
      expect(result.contributions['2025-01-01']['Linus'].files).toContain('file1.ts');
      expect(result.contributions['2025-01-01']['Linus'].files).toContain('file2.ts');
      expect(result.contributions['2025-01-01']['Linus'].files).toContain('file3.ts');

      // Metadata
      expect(result.metadata.totalAdditions).toBe(33); // 10 + 8 + 15
      expect(result.metadata.totalDeletions).toBe(8);   // 5 + 3 + 0
      expect(result.metadata.totalFiles).toBe(4);       // file1, file2, file3, file4
    });
  });
});
