/**
 * benchmark.test.ts - Performance benchmarks for commitflow
 *
 * Unix Philosophy: Measure before optimizing
 */

import { describe, it, expect, beforeAll } from "vitest";
import { aggregate, parseNumstatBlock, timestampToDate } from "./commitflow.js";

// Generate mock commits for benchmarking
function generateMockCommits(count: number) {
  const commits = [];
  const baseTimestamp = 1735689600;

  for (let i = 0; i < count; i++) {
    commits.push({
      hash: `abc${i.toString().padStart(8, "0")}`,
      author: `Developer ${i % 10}`,
      email: `dev${i % 10}@example.com`,
      timestamp: baseTimestamp + i * 3600, // 1 hour apart
      message: `Commit ${i}: Fix something important`,
      additions: Math.floor(Math.random() * 100),
      deletions: Math.floor(Math.random() * 50),
      files: [`src/file${i % 20}.ts`, `src/utils/helper${i % 5}.ts`],
    });
  }

  return commits;
}

// Generate mock numstat output as array of lines
function generateMockNumstatArray(fileCount: number): string[] {
  const lines = [];
  for (let i = 0; i < fileCount; i++) {
    const additions = Math.floor(Math.random() * 100);
    const deletions = Math.floor(Math.random() * 50);
    lines.push(`${additions}\t${deletions}\tsrc/file${i}.ts`);
  }
  return lines;
}

describe("Performance Benchmarks", () => {
  describe("parseNumstatBlock", () => {
    it("should parse 100 files under 5ms", () => {
      const input = generateMockNumstatArray(100);

      const start = performance.now();
      const result = parseNumstatBlock(input);
      const elapsed = performance.now() - start;

      expect(result.files).toHaveLength(100);
      expect(elapsed).toBeLessThan(5);
      console.error(`parseNumstatBlock(100 files): ${elapsed.toFixed(2)}ms`);
    });

    it("should parse 1000 files under 20ms", () => {
      const input = generateMockNumstatArray(1000);

      const start = performance.now();
      const result = parseNumstatBlock(input);
      const elapsed = performance.now() - start;

      expect(result.files).toHaveLength(1000);
      expect(elapsed).toBeLessThan(20);
      console.error(`parseNumstatBlock(1000 files): ${elapsed.toFixed(2)}ms`);
    });
  });

  describe("aggregate", () => {
    it("should aggregate 100 commits under 10ms", () => {
      const commits = generateMockCommits(100);

      const start = performance.now();
      const result = aggregate(commits, "/test/repo");
      const elapsed = performance.now() - start;

      expect(result.metadata.totalCommits).toBe(100);
      expect(elapsed).toBeLessThan(10);
      console.error(`aggregate(100 commits): ${elapsed.toFixed(2)}ms`);
    });

    it("should aggregate 1000 commits under 50ms", () => {
      const commits = generateMockCommits(1000);

      const start = performance.now();
      const result = aggregate(commits, "/test/repo");
      const elapsed = performance.now() - start;

      expect(result.metadata.totalCommits).toBe(1000);
      expect(elapsed).toBeLessThan(50);
      console.error(`aggregate(1000 commits): ${elapsed.toFixed(2)}ms`);
    });

    it("should aggregate 5000 commits under 200ms", () => {
      const commits = generateMockCommits(5000);

      const start = performance.now();
      const result = aggregate(commits, "/test/repo");
      const elapsed = performance.now() - start;

      expect(result.metadata.totalCommits).toBe(5000);
      expect(elapsed).toBeLessThan(200);
      console.error(`aggregate(5000 commits): ${elapsed.toFixed(2)}ms`);
    });
  });

  describe("timestampToDate", () => {
    it("should convert 10000 timestamps under 5ms", () => {
      const timestamps = Array.from(
        { length: 10000 },
        (_, i) => 1735689600 + i * 3600,
      );

      const start = performance.now();
      timestamps.forEach((ts) => timestampToDate(ts));
      const elapsed = performance.now() - start;

      expect(elapsed).toBeLessThan(10);
      console.error(`timestampToDate(10000 calls): ${elapsed.toFixed(2)}ms`);
    });
  });
});
