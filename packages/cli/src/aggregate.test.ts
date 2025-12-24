/**
 * Unit tests for commitflow-aggregate
 * Testing pure functions: no side effects, predictable output
 */

import { describe, it, expect } from "vitest";

// Pure function: timestamp to date string
function timestampToDate(ts: number): string {
  return new Date(ts * 1000).toISOString().split("T")[0];
}

// Pure function: aggregate commits
function aggregate(commits: any[], repo: string) {
  const contributions: Record<
    string,
    Record<string, { count: number; commits: any[] }>
  > = {};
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

describe("commitflow-aggregate", () => {
  describe("timestampToDate - Pure Function", () => {
    it("should convert timestamp to YYYY-MM-DD format", () => {
      // 2025-01-01 00:00:00 UTC = 1735689600
      const result = timestampToDate(1735689600);
      expect(result).toBe("2025-01-01");
    });

    it("should handle different timestamps correctly", () => {
      // 1735100000 seconds = 2024-12-25 (not 2025)
      const result = timestampToDate(1735100000);
      expect(result).toBe("2024-12-25");
    });

    it("should be deterministic - same input, same output", () => {
      const ts = 1735689600;
      const result1 = timestampToDate(ts);
      const result2 = timestampToDate(ts);
      expect(result1).toBe(result2);
    });
  });

  describe("aggregate - Pure Function", () => {
    const mockCommits = [
      {
        hash: "abc123",
        author: "Linus",
        email: "linus@example.com",
        timestamp: 1735689600, // 2025-01-01
        message: "Fix: kernel panic",
      },
      {
        hash: "def456",
        author: "Bill",
        email: "bill@example.com",
        timestamp: 1735689600, // 2025-01-01
        message: "Add: feature",
      },
      {
        hash: "ghi789",
        author: "Linus",
        email: "linus@example.com",
        timestamp: 1735776000, // 2025-01-02
        message: "Refactor: code",
      },
    ];

    it("should aggregate commits by date and author", () => {
      const result = aggregate(mockCommits, "/test/repo");

      expect(result.contributions["2025-01-01"]).toBeDefined();
      expect(result.contributions["2025-01-01"]["Linus"]).toBeDefined();
      expect(result.contributions["2025-01-01"]["Linus"].count).toBe(1);
      expect(result.contributions["2025-01-01"]["Bill"].count).toBe(1);
    });

    it("should calculate date range correctly", () => {
      const result = aggregate(mockCommits, "/test/repo");

      expect(result.dateRange.start).toBe(1735689600);
      expect(result.dateRange.end).toBe(1735776000);
    });

    it("should collect unique authors sorted alphabetically", () => {
      const result = aggregate(mockCommits, "/test/repo");

      expect(result.authors).toEqual(["Bill", "Linus"]);
    });

    it("should include metadata", () => {
      const result = aggregate(mockCommits, "/test/repo");

      expect(result.metadata.totalCommits).toBe(3);
      expect(result.metadata.totalAuthors).toBe(2);
      expect(result.metadata.generatedAt).toBeLessThanOrEqual(
        Date.now() / 1000,
      );
    });

    it("should handle empty commits array", () => {
      const result = aggregate([], "/test/repo");

      expect(result.contributions).toEqual({});
      expect(result.authors).toEqual([]);
      expect(result.metadata.totalCommits).toBe(0);
      expect(result.dateRange.start).toBe(0);
      expect(result.dateRange.end).toBe(0);
    });

    it("should preserve commit objects in contributions", () => {
      const result = aggregate(mockCommits, "/test/repo");

      const linusCommits = result.contributions["2025-01-01"]["Linus"].commits;
      expect(linusCommits).toHaveLength(1);
      expect(linusCommits[0].hash).toBe("abc123");
      expect(linusCommits[0].message).toBe("Fix: kernel panic");
    });
  });

  describe("Edge Cases", () => {
    it("should handle multiple commits from same author on same day", () => {
      const commits = [
        {
          hash: "abc123",
          author: "Linus",
          email: "linus@example.com",
          timestamp: 1735689600,
          message: "Commit 1",
        },
        {
          hash: "def456",
          author: "Linus",
          email: "linus@example.com",
          timestamp: 1735689700,
          message: "Commit 2",
        },
        {
          hash: "ghi789",
          author: "Linus",
          email: "linus@example.com",
          timestamp: 1735689800,
          message: "Commit 3",
        },
      ];

      const result = aggregate(commits, "/test/repo");

      expect(result.contributions["2025-01-01"]["Linus"].count).toBe(3);
      expect(result.contributions["2025-01-01"]["Linus"].commits).toHaveLength(
        3,
      );
    });

    it("should handle commits across multiple days", () => {
      const commits = [
        {
          hash: "abc123",
          author: "Dev",
          email: "dev@example.com",
          timestamp: 1735689600, // Day 1
          message: "Day 1",
        },
        {
          hash: "def456",
          author: "Dev",
          email: "dev@example.com",
          timestamp: 1735776000, // Day 2
          message: "Day 2",
        },
        {
          hash: "ghi789",
          author: "Dev",
          email: "dev@example.com",
          timestamp: 1735862400, // Day 3
          message: "Day 3",
        },
      ];

      const result = aggregate(commits, "/test/repo");

      expect(result.contributions["2025-01-01"]).toBeDefined();
      expect(result.contributions["2025-01-02"]).toBeDefined();
      expect(result.contributions["2025-01-03"]).toBeDefined();
      expect(Object.keys(result.contributions)).toHaveLength(3);
    });

    it("should handle same timestamp from different authors", () => {
      const commits = [
        {
          hash: "abc123",
          author: "Alice",
          email: "alice@example.com",
          timestamp: 1735689600,
          message: "Alice commit",
        },
        {
          hash: "def456",
          author: "Bob",
          email: "bob@example.com",
          timestamp: 1735689600,
          message: "Bob commit",
        },
      ];

      const result = aggregate(commits, "/test/repo");

      expect(result.contributions["2025-01-01"]["Alice"].count).toBe(1);
      expect(result.contributions["2025-01-01"]["Bob"].count).toBe(1);
    });
  });

  describe("Purity - No Side Effects", () => {
    it("should not modify input commits array", () => {
      const commits = [
        {
          hash: "abc123",
          author: "Test",
          email: "test@example.com",
          timestamp: 1735689600,
          message: "Test",
        },
      ];

      const originalCopy = JSON.parse(JSON.stringify(commits));
      aggregate(commits, "/test/repo");

      expect(commits).toEqual(originalCopy);
    });

    it("should return new object on each call", () => {
      const commits = [
        {
          hash: "abc123",
          author: "Test",
          email: "test@example.com",
          timestamp: 1735689600,
          message: "Test",
        },
      ];

      const result1 = aggregate(commits, "/test/repo");
      const result2 = aggregate(commits, "/test/repo");

      expect(result1).not.toBe(result2);
      expect(result1).toEqual(result2);
    });
  });
});
