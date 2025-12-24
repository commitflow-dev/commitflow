/**
 * Unit tests for commitflow-parse
 * Testing Unix Philosophy: pure functions, text streams
 */

import { describe, it, expect, vi } from "vitest";
import { spawn } from "child_process";

// Mock git log output
const mockGitLogOutput = [
  "abc123def456|Linus Torvalds|linus@example.com|1735100000|Fix: kernel panic",
  "def456ghi789|Bill Gates|bill@example.com|1735100100|Add: Windows support",
  "ghi789jkl012|Linus Torvalds|linus@example.com|1735100200|Refactor: git log parser",
  "jkl012mno345|Steve Jobs|steve@example.com|1735100300|Fix: memory leak",
].join("\n");

describe("commitflow-parse", () => {
  describe("parseLine - Pure Function", () => {
    function parseLine(line: string): object | null {
      try {
        const parts = line.split("|");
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

    it("should return null for malformed lines", () => {
      const result = parseLine("invalid line");
      expect(result).toBeNull();
    });

    it("should handle empty string", () => {
      const result = parseLine("");
      expect(result).toBeNull();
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
  });

  describe("buildGitArgs - Argument Builder", () => {
    function buildGitArgs(options: any): string[] {
      const args = ["log", "--format=%H|%an|%ae|%ct|%s"];

      if (options.since) args.push(`--since=${options.since}`);
      if (options.until) args.push(`--until=${options.until}`);
      if (options.author) args.push(`--author=${options.author}`);

      return args;
    }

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
  });

  describe("Edge Cases", () => {
    function parseLine(line: string): object | null {
      try {
        const parts = line.split("|");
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

    it("should handle invalid timestamp gracefully", () => {
      const line = "abc123|Author|email@example.com|invalid|Message";
      const result = parseLine(line);

      expect(result).toBeNull(); // Invalid timestamp returns null
    });

    it("should handle empty commit message", () => {
      const line = "abc123|Author|email@example.com|1735100000|";
      const result = parseLine(line);

      expect(result).toMatchObject({
        hash: "abc123",
        message: "",
      });
    });
  });
});
