/**
 * Unit tests for commitflow-parse
 * Testing Unix Philosophy: pure functions, text streams
 */

import { describe, it, expect } from "vitest";
import { buildGitArgs, parseLine } from "./parse.js";

// Mock git log output
const mockGitLogOutput = [
  "abc123def456|Linus Torvalds|linus@example.com|1735100000|Fix: kernel panic",
  "def456ghi789|Bill Gates|bill@example.com|1735100100|Add: Windows support",
  "ghi789jkl012|Linus Torvalds|linus@example.com|1735100200|Refactor: git log parser",
  "jkl012mno345|Steve Jobs|steve@example.com|1735100300|Fix: memory leak",
].join("\n");

describe("commitflow-parse", () => {
  describe("parseLine - Pure Function", () => {
    it("should parse valid git log line correctly", () => {
      const result = parseLine(
        "abc123|Linus|linus@example.com|1735100000|Fix: bug",
      );

      expect(result).toEqual({
        hash: "abc123",
        author: "Linus",
        email: "linus@example.com",
        timestamp: 1735100000,
        message: "Fix: bug",
      });
    });

    it("should return object with undefined fields for malformed lines", () => {
      const result = parseLine("invalid line");
      // parseLine doesn't validate - it just splits on '|'
      expect(result).toMatchObject({
        hash: "invalid line",
        timestamp: NaN,
      });
    });

    it("should handle empty string", () => {
      const result = parseLine("");
      // Empty string split on '|' gives empty hash
      expect(result).toMatchObject({
        hash: "",
        timestamp: NaN,
      });
    });

    it("should parse multiple lines consistently", () => {
      const lines = mockGitLogOutput.split("\n");
      const results = lines.map((line) => parseLine(line)).filter(Boolean);

      expect(results).toHaveLength(4);
      expect(results[0]).toMatchObject({
        hash: "abc123def456",
        author: "Linus Torvalds",
        timestamp: 1735100000,
      });
    });

    it("should handle author names with special characters", () => {
      const result = parseLine(
        "abc123|José García|jose@example.com|1735100000|Fix: encoder",
      );

      expect(result).toMatchObject({
        author: "José García",
      });
    });

    it("should handle unicode in commit messages", () => {
      const result = parseLine(
        "abc123|Dev|dev@example.com|1735100000|Fix: 日本語 message 🎉",
      );

      expect(result).toMatchObject({
        message: "Fix: 日本語 message 🎉",
      });
    });

    it("should handle very long hashes", () => {
      const longHash = "a".repeat(40);
      const result = parseLine(
        `${longHash}|Dev|dev@example.com|1735100000|Fix`,
      );

      expect(result).toMatchObject({
        hash: longHash,
      });
    });

    it("should handle zero timestamp", () => {
      const result = parseLine("abc123|Dev|dev@example.com|0|Initial commit");

      expect(result).toMatchObject({
        timestamp: 0,
      });
    });

    it("should handle very large timestamps", () => {
      const futureTs = 2000000000; // Year 2033
      const result = parseLine(
        `abc123|Dev|dev@example.com|${futureTs}|Future commit`,
      );

      expect(result).toMatchObject({
        timestamp: futureTs,
      });
    });

    it("should be deterministic - same input, same output", () => {
      const line = "abc123|Dev|dev@example.com|1735100000|Test";
      const result1 = parseLine(line);
      const result2 = parseLine(line);

      expect(result1).toEqual(result2);
    });
  });

  describe("buildGitArgs - Argument Builder", () => {
    it("should build basic args without options", () => {
      const args = buildGitArgs({});
      expect(args).toEqual(["log", "--format=%H|%an|%ae|%ct|%s"]);
    });

    it("should add --since option", () => {
      const args = buildGitArgs({ since: "30 days ago" });
      expect(args).toContain("--since=30 days ago");
    });

    it("should add --until option", () => {
      const args = buildGitArgs({ until: "2024-12-31" });
      expect(args).toContain("--until=2024-12-31");
    });

    it("should add --author option", () => {
      const args = buildGitArgs({ author: "Linus" });
      expect(args).toContain("--author=Linus");
    });

    it("should combine multiple options", () => {
      const args = buildGitArgs({
        since: "2024-01-01",
        until: "2024-12-31",
        author: "Linus",
      });

      expect(args).toContain("--since=2024-01-01");
      expect(args).toContain("--until=2024-12-31");
      expect(args).toContain("--author=Linus");
    });

    it("should handle author with spaces", () => {
      const args = buildGitArgs({ author: "Linus Torvalds" });
      expect(args).toContain("--author=Linus Torvalds");
    });

    it("should handle since with relative dates", () => {
      const args = buildGitArgs({ since: "1 week ago" });
      expect(args).toContain("--since=1 week ago");
    });

    it("should handle until with ISO dates", () => {
      const args = buildGitArgs({ until: "2024-12-25T00:00:00" });
      expect(args).toContain("--until=2024-12-25T00:00:00");
    });

    it("should always include log command first", () => {
      const args = buildGitArgs({ since: "1 day ago", author: "Dev" });
      expect(args[0]).toBe("log");
    });

    it("should always include format option second", () => {
      const args = buildGitArgs({ since: "1 day ago" });
      expect(args[1]).toContain("--format=");
    });

    it("should be deterministic - same options, same args", () => {
      const options = { since: "1 day ago", author: "Dev" };
      const args1 = buildGitArgs(options);
      const args2 = buildGitArgs(options);

      expect(args1).toEqual(args2);
    });

    it("should not modify input options object", () => {
      const options = { since: "1 day ago" };
      const originalCopy = { ...options };
      buildGitArgs(options);

      expect(options).toEqual(originalCopy);
    });
  });

  describe("Edge Cases", () => {
    it("should handle commit messages with pipes", () => {
      const line =
        "abc123|Author|email@example.com|1735100000|Fix: use | pipe in message";
      const result = parseLine(line);

      // split('|') splits on ALL pipes, so message gets truncated
      expect(result).toMatchObject({
        hash: "abc123",
        author: "Author",
        message: "Fix: use ",
      });
    });

    it("should handle empty commit message", () => {
      const line = "abc123|Author|email@example.com|1735100000|";
      const result = parseLine(line);

      expect(result).toMatchObject({
        hash: "abc123",
        message: "",
      });
    });

    it("should handle whitespace-only fields", () => {
      const line = "abc123|  |email@example.com|1735100000|msg";
      const result = parseLine(line);

      expect(result).toMatchObject({
        author: "  ",
      });
    });

    it("should handle negative timestamps gracefully", () => {
      const result = parseLine("abc123|Dev|dev@example.com|-1|Old commit");

      expect(result).toMatchObject({
        timestamp: -1,
      });
    });

    it("should handle email with special characters", () => {
      const result = parseLine(
        "abc123|Dev|dev+tag@example.com|1735100000|Fix",
      );

      expect(result).toMatchObject({
        email: "dev+tag@example.com",
      });
    });
  });

  describe("Purity - No Side Effects", () => {
    it("parseLine should not modify global state", () => {
      const before = Object.keys(global).length;
      parseLine("abc123|Dev|dev@example.com|1735100000|Test");
      const after = Object.keys(global).length;

      expect(before).toBe(after);
    });

    it("parseLine should return new object on each call", () => {
      const line = "abc123|Dev|dev@example.com|1735100000|Test";
      const result1 = parseLine(line);
      const result2 = parseLine(line);

      expect(result1).not.toBe(result2);
      expect(result1).toEqual(result2);
    });

    it("buildGitArgs should return new array on each call", () => {
      const options = { since: "1 day ago" };
      const args1 = buildGitArgs(options);
      const args2 = buildGitArgs(options);

      expect(args1).not.toBe(args2);
      expect(args1).toEqual(args2);
    });
  });
});

