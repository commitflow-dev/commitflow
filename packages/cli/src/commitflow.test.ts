/**
 * Unit tests for commitflow CLI
 * Testing single tool that does one thing well
 */

import { describe, it, expect } from "vitest";
import {
  timestampToDate,
  parseNumstat,
  aggregate,
  findAvailablePort,
} from "./commitflow.js";

describe("commitflow - Single Tool", () => {
  describe("timestampToDate - Pure Function", () => {
    it("should convert timestamp to YYYY-MM-DD format", () => {
      const result = timestampToDate(1735689600);
      expect(result).toBe("2025-01-01");
    });

    it("should be deterministic", () => {
      const ts = 1735689600;
      const result1 = timestampToDate(ts);
      const result2 = timestampToDate(ts);
      expect(result1).toBe(result2);
    });

    it("should handle epoch timestamp (1970-01-01)", () => {
      const result = timestampToDate(0);
      expect(result).toBe("1970-01-01");
    });

    it("should handle future timestamps", () => {
      // Year 2050
      const result = timestampToDate(2524608000);
      expect(result).toBe("2050-01-01");
    });

    it("should handle recent historical dates", () => {
      // 2020-03-15
      const result = timestampToDate(1584230400);
      expect(result).toBe("2020-03-15");
    });

    it("should return consistent string values", () => {
      const ts = 1735689600;
      const result1 = timestampToDate(ts);
      const result2 = timestampToDate(ts);
      expect(result1).toBe(result2);
      expect(result1).toBe("2025-01-01");
    });
  });

  describe("parseNumstat - Pure Function", () => {
    it("should parse numstat output correctly", () => {
      const output = "10\t5\tfile1.ts\n20\t3\tfile2.ts";
      const result = parseNumstat(output);

      expect(result.additions).toBe(30);
      expect(result.deletions).toBe(8);
      expect(result.files).toEqual(["file1.ts", "file2.ts"]);
    });

    it("should handle empty output", () => {
      const result = parseNumstat("");

      expect(result.additions).toBe(0);
      expect(result.deletions).toBe(0);
      expect(result.files).toEqual([]);
    });

    it("should handle binary files (- -)", () => {
      const output = "-\t-\tbinary.png\n5\t2\ttext.ts";
      const result = parseNumstat(output);

      // Binary files have "-" which becomes NaN, should be skipped
      expect(result.additions).toBe(5);
      expect(result.deletions).toBe(2);
      expect(result.files).toEqual(["binary.png", "text.ts"]);
    });

    it("should handle whitespace-only lines", () => {
      const output = "10\t5\tfile.ts\n   \n";
      const result = parseNumstat(output);

      expect(result.additions).toBe(10);
      expect(result.deletions).toBe(5);
      expect(result.files).toEqual(["file.ts"]);
    });

    it("should handle large numbers", () => {
      const output = "10000\t5000\tlarge-file.ts";
      const result = parseNumstat(output);

      expect(result.additions).toBe(10000);
      expect(result.deletions).toBe(5000);
    });

    it("should handle zero additions and deletions", () => {
      const output = "0\t0\tunchanged.ts";
      const result = parseNumstat(output);

      expect(result.additions).toBe(0);
      expect(result.deletions).toBe(0);
      expect(result.files).toEqual(["unchanged.ts"]);
    });

    it("should handle file paths with spaces", () => {
      const output = "10\t5\tpath/to/my file.ts";
      const result = parseNumstat(output);

      expect(result.files).toEqual(["path/to/my file.ts"]);
    });

    it("should handle multiple binary files", () => {
      const output = "-\t-\timage1.png\n-\t-\timage2.jpg\n5\t2\tcode.ts";
      const result = parseNumstat(output);

      expect(result.additions).toBe(5);
      expect(result.deletions).toBe(2);
      expect(result.files).toHaveLength(3);
    });

    it("should be deterministic", () => {
      const output = "10\t5\tfile.ts";
      const result1 = parseNumstat(output);
      const result2 = parseNumstat(output);

      expect(result1).toEqual(result2);
    });
  });

  describe("findAvailablePort - Port Discovery", () => {
    it("should find an available port starting from given port", async () => {
      const port = await findAvailablePort(9999);

      expect(port).toBeGreaterThanOrEqual(9999);
      expect(port).toBeLessThanOrEqual(10099);
    });

    it("should return a number", async () => {
      const port = await findAvailablePort(3000);

      expect(typeof port).toBe("number");
    });

    it("should return port in valid range", async () => {
      const port = await findAvailablePort(5000);

      expect(port).toBeGreaterThanOrEqual(1);
      expect(port).toBeLessThanOrEqual(65535);
    });
  });

  describe("aggregate - Pure Function", () => {
    const mockCommits = [
      {
        hash: "abc123",
        author: "Linus",
        email: "linus@example.com",
        timestamp: 1735689600,
        message: "Fix: kernel panic",
        additions: 10,
        deletions: 5,
        files: ["kernel.c"],
      },
      {
        hash: "def456",
        author: "Bill",
        email: "bill@example.com",
        timestamp: 1735689600,
        message: "Add: feature",
        additions: 20,
        deletions: 2,
        files: ["feature.ts"],
      },
      {
        hash: "ghi789",
        author: "Linus",
        email: "linus@example.com",
        timestamp: 1735776000,
        message: "Refactor: code",
        additions: 5,
        deletions: 10,
        files: ["refactor.ts"],
      },
    ];

    it("should aggregate commits by date and author", () => {
      const result = aggregate(mockCommits, "/test/repo");

      expect(result.contributions["2025-01-01"]).toBeDefined();
      expect(result.contributions["2025-01-01"]["Linus"]).toBeDefined();
      expect(result.contributions["2025-01-01"]["Linus"].count).toBe(1);
      expect(result.contributions["2025-01-01"]["Bill"].count).toBe(1);
    });

    it("should include metadata with file stats", () => {
      const result = aggregate(mockCommits, "/test/repo");

      expect(result.metadata.totalCommits).toBe(3);
      expect(result.metadata.totalAuthors).toBe(2);
      expect(result.metadata.totalAdditions).toBe(35);
      expect(result.metadata.totalDeletions).toBe(17);
      expect(result.metadata.totalFiles).toBe(3);
    });

    it("should handle empty commits array", () => {
      const result = aggregate([], "/test/repo");

      expect(result.contributions).toEqual({});
      expect(result.authors).toEqual([]);
      expect(result.metadata.totalCommits).toBe(0);
    });

    it("should aggregate additions/deletions per author per day", () => {
      const result = aggregate(mockCommits, "/test/repo");

      expect(result.contributions["2025-01-01"]["Linus"].additions).toBe(10);
      expect(result.contributions["2025-01-01"]["Linus"].deletions).toBe(5);
      expect(result.contributions["2025-01-01"]["Bill"].additions).toBe(20);
    });

    it("should sort authors alphabetically", () => {
      const result = aggregate(mockCommits, "/test/repo");

      expect(result.authors).toEqual(["Bill", "Linus"]);
    });

    it("should include generatedAt timestamp", () => {
      const now = Math.floor(Date.now() / 1000);
      const result = aggregate(mockCommits, "/test/repo");

      expect(result.metadata.generatedAt).toBeGreaterThanOrEqual(now - 1);
      expect(result.metadata.generatedAt).toBeLessThanOrEqual(now + 1);
    });

    it("should handle commits without file stats", () => {
      const commits = [
        {
          hash: "abc123",
          author: "Test",
          email: "test@test.com",
          timestamp: 1735689600,
          message: "Test",
        },
      ];

      const result = aggregate(commits, "/test/repo");

      expect(result.metadata.totalAdditions).toBe(0);
      expect(result.metadata.totalDeletions).toBe(0);
    });

    it("should track unique files across all commits", () => {
      const commits = [
        {
          hash: "abc1",
          author: "Dev",
          email: "dev@test.com",
          timestamp: 1735689600,
          message: "C1",
          additions: 5,
          deletions: 0,
          files: ["shared.ts", "a.ts"],
        },
        {
          hash: "abc2",
          author: "Dev",
          email: "dev@test.com",
          timestamp: 1735689700,
          message: "C2",
          additions: 5,
          deletions: 0,
          files: ["shared.ts", "b.ts"],
        },
      ];

      const result = aggregate(commits, "/test/repo");

      // shared.ts is only counted once
      expect(result.metadata.totalFiles).toBe(3);
    });
  });

  describe("Edge Cases", () => {
    it("should handle multiple commits from same author on same day", () => {
      const commits = [
        {
          hash: "abc1",
          author: "Linus",
          email: "linus@test.com",
          timestamp: 1735689600,
          message: "C1",
          additions: 10,
          deletions: 5,
          files: ["a.ts"],
        },
        {
          hash: "abc2",
          author: "Linus",
          email: "linus@test.com",
          timestamp: 1735689700,
          message: "C2",
          additions: 5,
          deletions: 2,
          files: ["b.ts"],
        },
      ];

      const result = aggregate(commits, "/test/repo");

      expect(result.contributions["2025-01-01"]["Linus"].count).toBe(2);
      expect(result.contributions["2025-01-01"]["Linus"].additions).toBe(15);
      expect(result.contributions["2025-01-01"]["Linus"].deletions).toBe(7);
    });

    it("should handle commits without file stats", () => {
      const commits = [
        {
          hash: "abc123",
          author: "Test",
          email: "test@test.com",
          timestamp: 1735689600,
          message: "Test",
        },
      ];

      const result = aggregate(commits, "/test/repo");

      expect(result.metadata.totalAdditions).toBe(0);
      expect(result.metadata.totalDeletions).toBe(0);
    });

    it("should handle single commit", () => {
      const commits = [
        {
          hash: "abc123",
          author: "Solo",
          email: "solo@test.com",
          timestamp: 1735689600,
          message: "Only commit",
          additions: 100,
          deletions: 0,
          files: ["new.ts"],
        },
      ];

      const result = aggregate(commits, "/test/repo");

      expect(result.metadata.totalCommits).toBe(1);
      expect(result.metadata.totalAuthors).toBe(1);
      expect(result.dateRange.start).toBe(1735689600);
      expect(result.dateRange.end).toBe(1735689600);
    });
  });

  describe("Purity - No Side Effects", () => {
    it("aggregate should not modify input commits array", () => {
      const commits = [
        {
          hash: "abc123",
          author: "Test",
          email: "test@test.com",
          timestamp: 1735689600,
          message: "Test",
          additions: 10,
          deletions: 5,
          files: ["a.ts"],
        },
      ];

      const originalCopy = JSON.parse(JSON.stringify(commits));
      aggregate(commits, "/test/repo");

      expect(commits).toEqual(originalCopy);
    });

    it("aggregate should return new object on each call", () => {
      const commits = [
        {
          hash: "abc123",
          author: "Test",
          email: "test@test.com",
          timestamp: 1735689600,
          message: "Test",
        },
      ];

      const result1 = aggregate(commits, "/test/repo");
      const result2 = aggregate(commits, "/test/repo");

      expect(result1).not.toBe(result2);
    });

    it("parseNumstat should return new object on each call", () => {
      const output = "10\t5\tfile.ts";
      const result1 = parseNumstat(output);
      const result2 = parseNumstat(output);

      expect(result1).not.toBe(result2);
      expect(result1).toEqual(result2);
    });
  });
});

