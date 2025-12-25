/**
 * changelogState.test.ts - Tests for changelog state management
 */

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  getStatePath,
  readState,
  writeState,
  updateState,
  resetState,
  filterNewCommits,
} from "./changelogState";
import { mkdirSync, rmSync, existsSync } from "fs";
import { join } from "path";
import { tmpdir } from "os";

describe("changelogState", () => {
  let testDir: string;

  beforeEach(() => {
    // Create temporary directory for tests
    testDir = `${tmpdir()}/commitflow-state-test-${Date.now()}`;
    mkdirSync(testDir, { recursive: true });
  });

  afterEach(() => {
    // Clean up test directory
    if (existsSync(testDir)) {
      rmSync(testDir, { recursive: true, force: true });
    }
  });

  describe("getStatePath", () => {
    it("should return correct path for default cwd", () => {
      const path = getStatePath();
      expect(path).toContain(".commitflow");
    });

    it("should return correct path for custom cwd", () => {
      const path = getStatePath("/custom/path");
      expect(path).toBe("/custom/path/.commitflow");
    });
  });

  describe("readState", () => {
    it("should return null when state file does not exist", () => {
      const result = readState(testDir);
      expect(result).toBeNull();
    });

    it("should read valid state file", () => {
      const { writeFileSync } = require("fs");
      const statePath = join(testDir, ".commitflow");
      writeFileSync(statePath, "abc123\n1735382400\n");

      const result = readState(testDir);
      expect(result).toEqual({
        lastGeneratedHash: "abc123",
        generatedAt: 1735382400,
      });
    });

    it("should handle malformed state file gracefully", () => {
      const { writeFileSync } = require("fs");
      const statePath = join(testDir, ".commitflow");
      writeFileSync(statePath, "invalid\ncontent");

      const result = readState(testDir);
      expect(result).toBeNull();
    });

    it("should handle empty state file", () => {
      const { writeFileSync } = require("fs");
      const statePath = join(testDir, ".commitflow");
      writeFileSync(statePath, "\n");

      const result = readState(testDir);
      expect(result).toBeNull();
    });

    it("should handle state file with extra whitespace", () => {
      const { writeFileSync } = require("fs");
      const statePath = join(testDir, ".commitflow");
      writeFileSync(statePath, "  abc123  \n  1735382400  \n");

      const result = readState(testDir);
      expect(result).toEqual({
        lastGeneratedHash: "abc123",
        generatedAt: 1735382400,
      });
    });
  });

  describe("writeState", () => {
    it("should write state file correctly", () => {
      const state = {
        lastGeneratedHash: "def456",
        generatedAt: 1735468800,
      };

      writeState(state, testDir);

      const { readFileSync } = require("fs");
      const statePath = join(testDir, ".commitflow");
      const content = readFileSync(statePath, "utf-8");

      expect(content).toBe("def456\n1735468800\n");
    });

    it("should overwrite existing state file", () => {
      const state1 = {
        lastGeneratedHash: "abc123",
        generatedAt: 1735382400,
      };
      const state2 = {
        lastGeneratedHash: "def456",
        generatedAt: 1735468800,
      };

      writeState(state1, testDir);
      writeState(state2, testDir);

      const result = readState(testDir);
      expect(result).toEqual(state2);
    });
  });

  describe("updateState", () => {
    it("should create new state file", () => {
      updateState("ghi789", testDir);

      const result = readState(testDir);
      expect(result?.lastGeneratedHash).toBe("ghi789");
      expect(result?.generatedAt).toBeGreaterThan(0);
    });

    it("should update existing state file", async () => {
      updateState("abc123", testDir);
      const firstResult = readState(testDir);

      // Wait at least 1 second to ensure timestamp changes (timestamp is in seconds)
      await new Promise((resolve) => setTimeout(resolve, 1100));
      updateState("def456", testDir);
      const secondResult = readState(testDir);

      expect(secondResult?.lastGeneratedHash).toBe("def456");
      expect(secondResult?.generatedAt).toBeGreaterThan(
        firstResult?.generatedAt || 0,
      );
    });
  });

  describe("resetState", () => {
    it("should reset state to specific hash", () => {
      updateState("abc123", testDir);
      resetState("xyz999", testDir);

      const result = readState(testDir);
      expect(result?.lastGeneratedHash).toBe("xyz999");
    });

    it("should create new state if none exists", () => {
      resetState("new123", testDir);

      const result = readState(testDir);
      expect(result?.lastGeneratedHash).toBe("new123");
    });
  });

  describe("filterNewCommits", () => {
    it("should return all commits when state is null", () => {
      const commits = [
        { hash: "abc123" },
        { hash: "def456" },
        { hash: "ghi789" },
      ];

      const result = filterNewCommits(commits, null);

      expect(result.newCommits).toEqual(commits);
      expect(result.latestHash).toBe("ghi789");
      expect(result.foundStateHash).toBe(false);
    });

    it("should return all commits when state hash not found", () => {
      const commits = [
        { hash: "abc123" },
        { hash: "def456" },
        { hash: "ghi789" },
      ];
      const state = { lastGeneratedHash: "xyz999", generatedAt: 1735382400 };

      const result = filterNewCommits(commits, state);

      expect(result.newCommits).toEqual(commits);
      expect(result.latestHash).toBe("ghi789");
      expect(result.foundStateHash).toBe(false);
    });

    it("should filter commits after state hash", () => {
      const commits = [
        { hash: "abc123" },
        { hash: "def456" },
        { hash: "ghi789" },
      ];
      const state = { lastGeneratedHash: "abc123", generatedAt: 1735382400 };

      const result = filterNewCommits(commits, state);

      expect(result.newCommits).toEqual([
        { hash: "def456" },
        { hash: "ghi789" },
      ]);
      expect(result.latestHash).toBe("ghi789");
      expect(result.foundStateHash).toBe(true);
    });

    it("should return empty commits when state hash is last", () => {
      const commits = [
        { hash: "abc123" },
        { hash: "def456" },
        { hash: "ghi789" },
      ];
      const state = { lastGeneratedHash: "ghi789", generatedAt: 1735382400 };

      const result = filterNewCommits(commits, state);

      expect(result.newCommits).toEqual([]);
      expect(result.latestHash).toBe("ghi789");
      expect(result.foundStateHash).toBe(true);
    });

    it("should handle empty commits array", () => {
      const commits: Array<{ hash: string }> = [];
      const state = { lastGeneratedHash: "abc123", generatedAt: 1735382400 };

      const result = filterNewCommits(commits, state);

      expect(result.newCommits).toEqual([]);
      expect(result.latestHash).toBeNull();
      expect(result.foundStateHash).toBe(false);
    });
  });
});
