/**
 * Unit tests for commitflow-aggregate
 * Testing pure functions: no side effects, predictable output
 */

import { describe, it, expect } from "vitest";
import { timestampToDate, aggregate } from "./aggregate.js";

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
        timestamp: 1735689600, // 2025-01-01
      },
      {
        hash: "def456",
        author: "Bill",
        timestamp: 1735689600, // 2025-01-01
      },
      {
        hash: "ghi789",
        author: "Linus",
        timestamp: 1735776000, // 2025-01-02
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
    });
  });

  describe("Edge Cases", () => {
    it("should handle multiple commits from same author on same day", () => {
      const commits = [
        { hash: "abc123", author: "Linus", timestamp: 1735689600 },
        { hash: "def456", author: "Linus", timestamp: 1735689700 },
        { hash: "ghi789", author: "Linus", timestamp: 1735689800 },
      ];

      const result = aggregate(commits, "/test/repo");

      expect(result.contributions["2025-01-01"]["Linus"].count).toBe(3);
      expect(result.contributions["2025-01-01"]["Linus"].commits).toHaveLength(
        3,
      );
    });

    it("should handle commits across multiple days", () => {
      const commits = [
        { hash: "abc123", author: "Dev", timestamp: 1735689600 }, // Day 1
        { hash: "def456", author: "Dev", timestamp: 1735776000 }, // Day 2
        { hash: "ghi789", author: "Dev", timestamp: 1735862400 }, // Day 3
      ];

      const result = aggregate(commits, "/test/repo");

      expect(result.contributions["2025-01-01"]).toBeDefined();
      expect(result.contributions["2025-01-02"]).toBeDefined();
      expect(result.contributions["2025-01-03"]).toBeDefined();
      expect(Object.keys(result.contributions)).toHaveLength(3);
    });

    it("should handle same timestamp from different authors", () => {
      const commits = [
        { hash: "abc123", author: "Alice", timestamp: 1735689600 },
        { hash: "def456", author: "Bob", timestamp: 1735689600 },
      ];

      const result = aggregate(commits, "/test/repo");

      expect(result.contributions["2025-01-01"]["Alice"].count).toBe(1);
      expect(result.contributions["2025-01-01"]["Bob"].count).toBe(1);
    });
  });

  describe("Purity - No Side Effects", () => {
    it("should not modify input commits array", () => {
      const commits = [
        { hash: "abc123", author: "Test", timestamp: 1735689600 },
      ];

      const originalCopy = JSON.parse(JSON.stringify(commits));
      aggregate(commits, "/test/repo");

      expect(commits).toEqual(originalCopy);
    });

    it("should return new object on each call", () => {
      const commits = [
        { hash: "abc123", author: "Test", timestamp: 1735689600 },
      ];

      const result1 = aggregate(commits, "/test/repo");
      const result2 = aggregate(commits, "/test/repo");

      expect(result1).not.toBe(result2);
    });
  });
});
