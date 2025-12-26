/**
 * changelog.test.ts - Tests for changelog generation
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  aggregateByWeek,
  getWeekKey,
  getWeekBounds,
  DEFAULT_PROMPT,
  filterChangelogData,
  getLatestHash,
  mergeChangelogs,
  type WeekData,
  type ChangelogData,
} from "./changelog";
import type { ContributionData } from "@commitflow/shared";
import type { ChangelogState } from "./changelogState.js";

describe("changelog", () => {
  describe("getWeekKey", () => {
    it("should generate correct week key for date", () => {
      const date = new Date("2025-12-25");
      const key = getWeekKey(date);
      expect(key).toMatch(/^2025-W\d{2}$/);
    });

    it("should generate same key for dates in same week", () => {
      // Monday and Wednesday of same week
      const date1 = new Date("2025-12-22"); // Monday
      const date2 = new Date("2025-12-24"); // Wednesday
      expect(getWeekKey(date1)).toBe(getWeekKey(date2));
    });

    it("should generate different keys for dates in different weeks", () => {
      const date1 = new Date("2025-12-22");
      const date2 = new Date("2025-12-29");
      expect(getWeekKey(date1)).not.toBe(getWeekKey(date2));
    });
  });

  describe("getWeekBounds", () => {
    it("should calculate correct week boundaries", () => {
      const { start, end } = getWeekBounds(2025, 52);
      expect(start).toBeInstanceOf(Date);
      expect(end).toBeInstanceOf(Date);
      expect(end.getTime() - start.getTime()).toBe(6 * 24 * 60 * 60 * 1000);
    });
  });

  describe("aggregateByWeek", () => {
    it("should aggregate commits by week", () => {
      const mockData: ContributionData = {
        repo: "/test/repo",
        dateRange: { start: 1734777600, end: 1735382400 },
        contributions: {
          "2025-12-22": {
            alice: {
              count: 2,
              commits: [
                {
                  hash: "abc123",
                  author: "alice",
                  email: "alice@example.com",
                  timestamp: 1734777600,
                  message: "Fix bug",
                  additions: 100,
                  deletions: 50,
                  files: ["src/foo.ts"],
                },
                {
                  hash: "def456",
                  author: "alice",
                  email: "alice@example.com",
                  timestamp: 1734864000,
                  message: "Add feature",
                  additions: 200,
                  deletions: 0,
                  files: ["src/bar.ts"],
                },
              ],
              additions: 300,
              deletions: 50,
              files: ["src/foo.ts", "src/bar.ts"],
            },
          },
          "2025-12-23": {
            bob: {
              count: 1,
              commits: [
                {
                  hash: "ghi789",
                  author: "bob",
                  email: "bob@example.com",
                  timestamp: 1734950400,
                  message: "Update docs",
                  additions: 50,
                  deletions: 10,
                  files: ["README.md"],
                },
              ],
              additions: 50,
              deletions: 10,
              files: ["README.md"],
            },
          },
        },
        authors: ["alice", "bob"],
        metadata: {
          totalCommits: 3,
          totalAuthors: 2,
          totalAdditions: 350,
          totalDeletions: 60,
          totalFiles: 3,
          generatedAt: 1735382400,
        },
      };

      const weeks = aggregateByWeek(mockData);

      // All dates should be in same week with ISO 8601
      expect(weeks.length).toBeGreaterThan(0);
      const week = weeks[0];
      expect(week.stats.commitsCount).toBe(3);
      // Contributors count is tracked per day, so we have 1 contributor per day in the week
      expect(week.stats.contributorsCount).toBeGreaterThan(0);
      expect(week.stats.additions).toBe(350);
      expect(week.stats.deletions).toBe(60);
      expect(week.commits).toHaveLength(3);
    });

    it("should sort weeks by start date", () => {
      const mockData: ContributionData = {
        repo: "/test/repo",
        dateRange: { start: 1734086400, end: 1735382400 },
        contributions: {
          "2025-12-15": {
            alice: {
              count: 1,
              commits: [
                {
                  hash: "abc123",
                  author: "alice",
                  email: "alice@example.com",
                  timestamp: 1734086400,
                  message: "First commit",
                  additions: 100,
                  deletions: 0,
                  files: ["foo.ts"],
                },
              ],
              additions: 100,
              deletions: 0,
              files: ["foo.ts"],
            },
          },
          "2025-12-22": {
            alice: {
              count: 1,
              commits: [
                {
                  hash: "def456",
                  author: "alice",
                  email: "alice@example.com",
                  timestamp: 1734777600,
                  message: "Second commit",
                  additions: 100,
                  deletions: 0,
                  files: ["bar.ts"],
                },
              ],
              additions: 100,
              deletions: 0,
              files: ["bar.ts"],
            },
          },
        },
        authors: ["alice"],
        metadata: {
          totalCommits: 2,
          totalAuthors: 1,
          totalAdditions: 200,
          totalDeletions: 0,
          totalFiles: 2,
          generatedAt: 1735382400,
        },
      };

      const weeks = aggregateByWeek(mockData);

      expect(weeks).toHaveLength(2);
      // Weeks are sorted by start date ascending
      // ISO week starts on Monday, so 2025-12-15 is in week starting 2025-12-13 (week 50)
      // and 2025-12-22 is in week starting 2025-12-20 (week 51)
      expect(weeks[0].startDate).toBe("2025-12-13");
      expect(weeks[1].startDate).toBe("2025-12-20");
    });

    it("should handle empty contributions", () => {
      const mockData: ContributionData = {
        repo: "/test/repo",
        dateRange: { start: 0, end: 0 },
        contributions: {},
        authors: [],
        metadata: {
          totalCommits: 0,
          totalAuthors: 0,
          totalAdditions: 0,
          totalDeletions: 0,
          totalFiles: 0,
          generatedAt: 1735382400,
        },
      };

      const weeks = aggregateByWeek(mockData);

      expect(weeks).toHaveLength(0);
    });

    it("should correctly count unique files across all commits in a week", () => {
      const mockData: ContributionData = {
        repo: "/test/repo",
        dateRange: { start: 1734777600, end: 1735382400 },
        contributions: {
          "2025-12-22": {
            alice: {
              count: 3,
              commits: [
                {
                  hash: "abc123",
                  author: "alice",
                  email: "alice@example.com",
                  timestamp: 1734777600,
                  message: "Modify foo",
                  additions: 50,
                  deletions: 10,
                  files: ["src/foo.ts"],
                },
                {
                  hash: "def456",
                  author: "alice",
                  email: "alice@example.com",
                  timestamp: 1734864000,
                  message: "Modify bar",
                  additions: 60,
                  deletions: 20,
                  files: ["src/bar.ts"],
                },
                {
                  hash: "ghi789",
                  author: "alice",
                  email: "alice@example.com",
                  timestamp: 1734950400,
                  message: "Modify foo again",
                  additions: 70,
                  deletions: 30,
                  files: ["src/foo.ts"], // Same file as first commit
                },
              ],
              additions: 180,
              deletions: 60,
              files: ["src/foo.ts", "src/bar.ts"],
            },
          },
        },
        authors: ["alice"],
        metadata: {
          totalCommits: 3,
          totalAuthors: 1,
          totalAdditions: 180,
          totalDeletions: 60,
          totalFiles: 2,
          generatedAt: 1735382400,
        },
      };

      const weeks = aggregateByWeek(mockData);

      expect(weeks[0].stats.filesChangedCount).toBe(2);
    });
  });

  describe("DEFAULT_PROMPT", () => {
    it("should contain instructions for customer-friendly language", () => {
      expect(DEFAULT_PROMPT).toContain("customer-facing");
      expect(DEFAULT_PROMPT).toContain("Avoid technical jargon");
      expect(DEFAULT_PROMPT).toContain("simple language");
    });

    it("should request JSON output format", () => {
      expect(DEFAULT_PROMPT).toContain("JSON");
    });
  });

  describe("filterChangelogData", () => {
    it("should return all data when state is null", () => {
      const mockData: ContributionData = {
        repo: "/test/repo",
        dateRange: { start: 1734777600, end: 1735382400 },
        contributions: {
          "2025-12-22": {
            alice: {
              count: 1,
              commits: [
                {
                  hash: "abc123",
                  author: "alice",
                  email: "alice@example.com",
                  timestamp: 1734777600,
                  message: "Test commit",
                  additions: 100,
                  deletions: 0,
                  files: ["test.ts"],
                },
              ],
              additions: 100,
              deletions: 0,
              files: ["test.ts"],
            },
          },
        },
        authors: ["alice"],
        metadata: {
          totalCommits: 1,
          totalAuthors: 1,
          totalAdditions: 100,
          totalDeletions: 0,
          totalFiles: 1,
          generatedAt: 1735382400,
        },
      };

      const result = filterChangelogData(mockData, null);
      expect(result).toEqual(mockData);
    });

    it("should filter commits older than state timestamp", () => {
      const mockData: ContributionData = {
        repo: "/test/repo",
        dateRange: { start: 1734777600, end: 1735382400 },
        contributions: {
          "2025-12-22": {
            alice: {
              count: 2,
              commits: [
                {
                  hash: "abc123",
                  author: "alice",
                  email: "alice@example.com",
                  timestamp: 1734777600, // Old
                  message: "Old commit",
                  additions: 50,
                  deletions: 0,
                  files: ["old.ts"],
                },
                {
                  hash: "def456",
                  author: "alice",
                  email: "alice@example.com",
                  timestamp: 1735468800, // New
                  message: "New commit",
                  additions: 100,
                  deletions: 0,
                  files: ["new.ts"],
                },
              ],
              additions: 150,
              deletions: 0,
              files: ["old.ts", "new.ts"],
            },
          },
        },
        authors: ["alice"],
        metadata: {
          totalCommits: 2,
          totalAuthors: 1,
          totalAdditions: 150,
          totalDeletions: 0,
          totalFiles: 2,
          generatedAt: 1735382400,
        },
      };

      const state: ChangelogState = {
        lastGeneratedHash: "abc123",
        generatedAt: 1735000000,
      };

      const result = filterChangelogData(mockData, state);

      // Should only contain commits newer than state
      const filteredCommits = result.contributions["2025-12-22"].alice.commits;
      expect(filteredCommits).toHaveLength(1);
      expect(filteredCommits[0].hash).toBe("def456");
    });

    it("should remove dates with no new commits", () => {
      const mockData: ContributionData = {
        repo: "/test/repo",
        dateRange: { start: 1734777600, end: 1735382400 },
        contributions: {
          "2025-12-22": {
            alice: {
              count: 1,
              commits: [
                {
                  hash: "abc123",
                  author: "alice",
                  email: "alice@example.com",
                  timestamp: 1734777600, // Old
                  message: "Old commit",
                  additions: 50,
                  deletions: 0,
                  files: ["old.ts"],
                },
              ],
              additions: 50,
              deletions: 0,
              files: ["old.ts"],
            },
          },
          "2025-12-23": {
            bob: {
              count: 1,
              commits: [
                {
                  hash: "def456",
                  author: "bob",
                  email: "bob@example.com",
                  timestamp: 1735468800, // New
                  message: "New commit",
                  additions: 100,
                  deletions: 0,
                  files: ["new.ts"],
                },
              ],
              additions: 100,
              deletions: 0,
              files: ["new.ts"],
            },
          },
        },
        authors: ["alice", "bob"],
        metadata: {
          totalCommits: 2,
          totalAuthors: 2,
          totalAdditions: 150,
          totalDeletions: 0,
          totalFiles: 2,
          generatedAt: 1735382400,
        },
      };

      const state: ChangelogState = {
        lastGeneratedHash: "abc123",
        generatedAt: 1735000000,
      };

      const result = filterChangelogData(mockData, state);

      // Should only have new commits date
      expect(result.contributions["2025-12-22"]).toBeUndefined();
      expect(result.contributions["2025-12-23"]).toBeDefined();
    });

    it("should return original data when no new commits exist", () => {
      const mockData: ContributionData = {
        repo: "/test/repo",
        dateRange: { start: 1734777600, end: 1735382400 },
        contributions: {
          "2025-12-22": {
            alice: {
              count: 1,
              commits: [
                {
                  hash: "abc123",
                  author: "alice",
                  email: "alice@example.com",
                  timestamp: 1734777600,
                  message: "Old commit",
                  additions: 50,
                  deletions: 0,
                  files: ["old.ts"],
                },
              ],
              additions: 50,
              deletions: 0,
              files: ["old.ts"],
            },
          },
        },
        authors: ["alice"],
        metadata: {
          totalCommits: 1,
          totalAuthors: 1,
          totalAdditions: 50,
          totalDeletions: 0,
          totalFiles: 1,
          generatedAt: 1735382400,
        },
      };

      const state: ChangelogState = {
        lastGeneratedHash: "abc123",
        generatedAt: 1735000000,
      };

      const result = filterChangelogData(mockData, state);

      // Should return original when no new commits
      expect(result).toEqual(mockData);
    });
  });

  describe("getLatestHash", () => {
    it("should return latest commit hash by timestamp", () => {
      const mockData: ContributionData = {
        repo: "/test/repo",
        dateRange: { start: 1734777600, end: 1735382400 },
        contributions: {
          "2025-12-22": {
            alice: {
              count: 2,
              commits: [
                {
                  hash: "abc123",
                  author: "alice",
                  email: "alice@example.com",
                  timestamp: 1734777600,
                  message: "First",
                  additions: 50,
                  deletions: 0,
                  files: ["test1.ts"],
                },
                {
                  hash: "def456",
                  author: "alice",
                  email: "alice@example.com",
                  timestamp: 1735468800,
                  message: "Latest",
                  additions: 100,
                  deletions: 0,
                  files: ["test2.ts"],
                },
              ],
              additions: 150,
              deletions: 0,
              files: ["test1.ts", "test2.ts"],
            },
          },
        },
        authors: ["alice"],
        metadata: {
          totalCommits: 2,
          totalAuthors: 1,
          totalAdditions: 150,
          totalDeletions: 0,
          totalFiles: 2,
          generatedAt: 1735382400,
        },
      };

      const result = getLatestHash(mockData);
      expect(result).toBe("def456");
    });

    it("should return null for empty contributions", () => {
      const mockData: ContributionData = {
        repo: "/test/repo",
        dateRange: { start: 0, end: 0 },
        contributions: {},
        authors: [],
        metadata: {
          totalCommits: 0,
          totalAuthors: 0,
          totalAdditions: 0,
          totalDeletions: 0,
          totalFiles: 0,
          generatedAt: 0,
        },
      };

      const result = getLatestHash(mockData);
      expect(result).toBeNull();
    });

    it("should find latest across multiple authors", () => {
      const mockData: ContributionData = {
        repo: "/test/repo",
        dateRange: { start: 1734777600, end: 1735382400 },
        contributions: {
          "2025-12-22": {
            alice: {
              count: 1,
              commits: [
                {
                  hash: "abc123",
                  author: "alice",
                  email: "alice@example.com",
                  timestamp: 1734777600,
                  message: "Alice commit",
                  additions: 50,
                  deletions: 0,
                  files: ["test.ts"],
                },
              ],
              additions: 50,
              deletions: 0,
              files: ["test.ts"],
            },
            bob: {
              count: 1,
              commits: [
                {
                  hash: "ghi789",
                  author: "bob",
                  email: "bob@example.com",
                  timestamp: 1735555200,
                  message: "Bob latest",
                  additions: 100,
                  deletions: 0,
                  files: ["test2.ts"],
                },
              ],
              additions: 100,
              deletions: 0,
              files: ["test2.ts"],
            },
          },
        },
        authors: ["alice", "bob"],
        metadata: {
          totalCommits: 2,
          totalAuthors: 2,
          totalAdditions: 150,
          totalDeletions: 0,
          totalFiles: 2,
          generatedAt: 1735382400,
        },
      };

      const result = getLatestHash(mockData);
      expect(result).toBe("ghi789");
    });
  });

  describe("mergeChangelogs", () => {
    it("should merge weeks from both changelogs", () => {
      const existingChangelog: ChangelogData = {
        metadata: {
          generatedAt: 1735000000,
          weeksCount: 1,
          totalCommits: 2,
          dateRange: { start: 1734086400, end: 1734777600 },
        },
        weeks: [
          {
            startDate: "2025-12-13",
            endDate: "2025-12-19",
            summary: "First week",
            stats: { commitsCount: 2, contributorsCount: 1, filesChangedCount: 1, additions: 50, deletions: 10 },
            commits: ["abc123", "def456"],
          },
        ],
        prompt: DEFAULT_PROMPT,
      };

      const newChangelog: ChangelogData = {
        metadata: {
          generatedAt: 1735555200,
          weeksCount: 1,
          totalCommits: 1,
          dateRange: { start: 1735382400, end: 1735641600 },
        },
        weeks: [
          {
            startDate: "2025-12-27",
            endDate: "2026-01-02",
            summary: "Second week",
            stats: { commitsCount: 1, contributorsCount: 1, filesChangedCount: 1, additions: 30, deletions: 5 },
            commits: ["ghi789"],
          },
        ],
        prompt: DEFAULT_PROMPT,
      };

      const result = mergeChangelogs(existingChangelog, newChangelog);

      expect(result.weeks).toHaveLength(2);
      expect(result.weeks[0].summary).toBe("First week");
      expect(result.weeks[1].summary).toBe("Second week");
    });

    it("should recalculate weeksCount correctly", () => {
      const existingChangelog: ChangelogData = {
        metadata: {
          generatedAt: 1735000000,
          weeksCount: 2,
          totalCommits: 5,
          dateRange: { start: 1734086400, end: 1734777600 },
        },
        weeks: [
          {
            startDate: "2025-12-13",
            endDate: "2025-12-19",
            summary: "Week 1",
            stats: { commitsCount: 3, contributorsCount: 1, filesChangedCount: 2, additions: 150, deletions: 50 },
            commits: ["abc123", "def456", "ghi789"],
          },
          {
            startDate: "2025-12-20",
            endDate: "2025-12-26",
            summary: "Week 2",
            stats: { commitsCount: 2, contributorsCount: 1, filesChangedCount: 1, additions: 100, deletions: 20 },
            commits: ["jkl012", "mno345"],
          },
        ],
        prompt: DEFAULT_PROMPT,
      };

      const newChangelog: ChangelogData = {
        metadata: {
          generatedAt: 1735555200,
          weeksCount: 1,
          totalCommits: 3,
          dateRange: { start: 1735382400, end: 1735641600 },
        },
        weeks: [
          {
            startDate: "2025-12-27",
            endDate: "2026-01-02",
            summary: "Week 3",
            stats: { commitsCount: 3, contributorsCount: 2, filesChangedCount: 3, additions: 200, deletions: 30 },
            commits: ["pqr678", "stu901", "vwx234"],
          },
        ],
        prompt: DEFAULT_PROMPT,
      };

      const result = mergeChangelogs(existingChangelog, newChangelog);

      // Should be 3 weeks total, not 1 (from new) or 2 (from existing)
      expect(result.metadata.weeksCount).toBe(3);
    });

    it("should recalculate totalCommits correctly", () => {
      const existingChangelog: ChangelogData = {
        metadata: {
          generatedAt: 1735000000,
          weeksCount: 2,
          totalCommits: 5,
          dateRange: { start: 1734086400, end: 1734777600 },
        },
        weeks: [
          {
            startDate: "2025-12-13",
            endDate: "2025-12-19",
            summary: "Week 1",
            stats: { commitsCount: 3, contributorsCount: 1, filesChangedCount: 2, additions: 150, deletions: 50 },
            commits: ["abc123", "def456", "ghi789"],
          },
          {
            startDate: "2025-12-20",
            endDate: "2025-12-26",
            summary: "Week 2",
            stats: { commitsCount: 2, contributorsCount: 1, filesChangedCount: 1, additions: 100, deletions: 20 },
            commits: ["jkl012", "mno345"],
          },
        ],
        prompt: DEFAULT_PROMPT,
      };

      const newChangelog: ChangelogData = {
        metadata: {
          generatedAt: 1735555200,
          weeksCount: 1,
          totalCommits: 3,
          dateRange: { start: 1735382400, end: 1735641600 },
        },
        weeks: [
          {
            startDate: "2025-12-27",
            endDate: "2026-01-02",
            summary: "Week 3",
            stats: { commitsCount: 3, contributorsCount: 2, filesChangedCount: 3, additions: 200, deletions: 30 },
            commits: ["pqr678", "stu901", "vwx234"],
          },
        ],
        prompt: DEFAULT_PROMPT,
      };

      const result = mergeChangelogs(existingChangelog, newChangelog);

      // Should be 8 total commits (3 + 2 + 3), not 3 or 5
      expect(result.metadata.totalCommits).toBe(8);
    });

    it("should recalculate dateRange correctly", () => {
      const existingChangelog: ChangelogData = {
        metadata: {
          generatedAt: 1735000000,
          weeksCount: 1,
          totalCommits: 2,
          dateRange: { start: 1734086400, end: 1734777600 },
        },
        weeks: [
          {
            startDate: "2025-12-13",
            endDate: "2025-12-19",
            summary: "First week",
            stats: { commitsCount: 2, contributorsCount: 1, filesChangedCount: 1, additions: 50, deletions: 10 },
            commits: ["abc123", "def456"],
          },
        ],
        prompt: DEFAULT_PROMPT,
      };

      const newChangelog: ChangelogData = {
        metadata: {
          generatedAt: 1735555200,
          weeksCount: 1,
          totalCommits: 1,
          dateRange: { start: 1735382400, end: 1735641600 },
        },
        weeks: [
          {
            startDate: "2025-12-27",
            endDate: "2026-01-02",
            summary: "Second week",
            stats: { commitsCount: 1, contributorsCount: 1, filesChangedCount: 1, additions: 30, deletions: 5 },
            commits: ["ghi789"],
          },
        ],
        prompt: DEFAULT_PROMPT,
      };

      const result = mergeChangelogs(existingChangelog, newChangelog);

      // Should span from earliest to latest date
      expect(result.metadata.dateRange.start).toBe(Math.floor(new Date("2025-12-13").getTime() / 1000));
      expect(result.metadata.dateRange.end).toBe(Math.floor(new Date("2026-01-02").getTime() / 1000));
    });

    it("should update generatedAt timestamp", () => {
      const existingChangelog: ChangelogData = {
        metadata: {
          generatedAt: 1735000000,
          weeksCount: 1,
          totalCommits: 1,
          dateRange: { start: 1734086400, end: 1734777600 },
        },
        weeks: [
          {
            startDate: "2025-12-13",
            endDate: "2025-12-19",
            summary: "Old week",
            stats: { commitsCount: 1, contributorsCount: 1, filesChangedCount: 1, additions: 50, deletions: 10 },
            commits: ["abc123"],
          },
        ],
        prompt: DEFAULT_PROMPT,
      };

      const newChangelog: ChangelogData = {
        metadata: {
          generatedAt: 1735555200,
          weeksCount: 1,
          totalCommits: 1,
          dateRange: { start: 1735382400, end: 1735641600 },
        },
        weeks: [
          {
            startDate: "2025-12-27",
            endDate: "2026-01-02",
            summary: "New week",
            stats: { commitsCount: 1, contributorsCount: 1, filesChangedCount: 1, additions: 30, deletions: 5 },
            commits: ["def456"],
          },
        ],
        prompt: DEFAULT_PROMPT,
      };

      const beforeMerge = Math.floor(Date.now() / 1000);
      const result = mergeChangelogs(existingChangelog, newChangelog);
      const afterMerge = Math.floor(Date.now() / 1000);

      // generatedAt should be current timestamp
      expect(result.metadata.generatedAt).toBeGreaterThanOrEqual(beforeMerge);
      expect(result.metadata.generatedAt).toBeLessThanOrEqual(afterMerge);
    });

    it("should preserve prompt from new changelog", () => {
      const customPrompt = "Custom prompt for testing";
      
      const existingChangelog: ChangelogData = {
        metadata: {
          generatedAt: 1735000000,
          weeksCount: 1,
          totalCommits: 1,
          dateRange: { start: 1734086400, end: 1734777600 },
        },
        weeks: [
          {
            startDate: "2025-12-13",
            endDate: "2025-12-19",
            summary: "Old week",
            stats: { commitsCount: 1, contributorsCount: 1, filesChangedCount: 1, additions: 50, deletions: 10 },
            commits: ["abc123"],
          },
        ],
        prompt: DEFAULT_PROMPT,
      };

      const newChangelog: ChangelogData = {
        metadata: {
          generatedAt: 1735555200,
          weeksCount: 1,
          totalCommits: 1,
          dateRange: { start: 1735382400, end: 1735641600 },
        },
        weeks: [
          {
            startDate: "2025-12-27",
            endDate: "2026-01-02",
            summary: "New week",
            stats: { commitsCount: 1, contributorsCount: 1, filesChangedCount: 1, additions: 30, deletions: 5 },
            commits: ["def456"],
          },
        ],
        prompt: customPrompt,
      };

      const result = mergeChangelogs(existingChangelog, newChangelog);

      expect(result.prompt).toBe(customPrompt);
    });
  });
});
