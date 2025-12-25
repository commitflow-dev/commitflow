/**
 * use command tests
 *
 * Integration tests using real file system operations
 * This avoids complex mocking issues with ESM imports
 */

import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  resolvePackagePath,
  loadComponentManifest,
  useCommand,
} from "./use.js";
import { tmpdir } from "os";
import { join } from "path";
import { mkdirSync, rmSync, existsSync, writeFileSync, readFileSync } from "fs";

describe("use command", () => {
  describe("resolvePackagePath", () => {
    it("should resolve package path for valid component", () => {
      const packagePath = resolvePackagePath("changelog");

      expect(packagePath).toBeDefined();
      expect(packagePath).toContain("react");
      expect(existsSync(packagePath)).toBe(true);
    });

    it("should handle @react/ prefix", () => {
      const path1 = resolvePackagePath("changelog");
      const path2 = resolvePackagePath("@react/changelog");

      expect(path1).toBe(path2);
    });
  });

  describe("loadComponentManifest", () => {
    it("should load manifest for valid component", () => {
      const packagePath = resolvePackagePath("changelog");
      const manifest = loadComponentManifest(packagePath, "changelog");

      expect(manifest).toBeDefined();
      expect(manifest.files).toBeInstanceOf(Array);
      expect(manifest.files.length).toBeGreaterThan(0);
      expect(manifest.export).toBe("Changelog");
    });

    it("should throw error for invalid component", () => {
      const packagePath = resolvePackagePath("changelog");

      expect(() => loadComponentManifest(packagePath, "nonexistent")).toThrow(
        'Component "nonexistent" not found',
      );
    });

    it("should list available components in error message", () => {
      const packagePath = resolvePackagePath("changelog");

      expect(() => loadComponentManifest(packagePath, "nonexistent")).toThrow(
        "Available:",
      );
    });
  });

  describe("useCommand", () => {
    let tempDir: string;
    let testOutputDir: string;

    beforeEach(() => {
      tempDir = join(tmpdir(), `commitflow-test-${Date.now()}`);
      testOutputDir = join(tempDir, "components", "ui");
      mkdirSync(testOutputDir, { recursive: true });
    });

    afterEach(() => {
      if (existsSync(tempDir)) {
        rmSync(tempDir, { recursive: true, force: true });
      }
    });

    it("should copy files successfully with force overwrite", async () => {
      const copiedFiles = await useCommand({
        component: "changelog",
        path: testOutputDir,
        overwrite: "force",
      });

      expect(copiedFiles.length).toBeGreaterThan(0);
      expect(copiedFiles[0]).toContain("Changelog.tsx");
      expect(existsSync(copiedFiles[0])).toBe(true);
    });

    it("should skip existing files when overwrite=skip", async () => {
      // Create existing file
      const existingFile = join(testOutputDir, "Changelog.tsx");
      writeFileSync(existingFile, "// existing content", "utf-8");

      const copiedFiles = await useCommand({
        component: "changelog",
        path: testOutputDir,
        overwrite: "skip",
      });

      expect(copiedFiles).toHaveLength(0);

      // Verify original content preserved
      const content = readFileSync(existingFile, "utf-8");
      expect(content).toBe("// existing content");
    });

    it("should overwrite existing files when overwrite=force", async () => {
      // Create existing file
      const existingFile = join(testOutputDir, "Changelog.tsx");
      writeFileSync(existingFile, "// existing content", "utf-8");

      const copiedFiles = await useCommand({
        component: "changelog",
        path: testOutputDir,
        overwrite: "force",
      });

      expect(copiedFiles.length).toBeGreaterThan(0);

      // Verify content was overwritten
      const content = readFileSync(existingFile, "utf-8");
      expect(content).not.toBe("// existing content");
    });

    it("should strip header comments from copied files", async () => {
      const copiedFiles = await useCommand({
        component: "changelog",
        path: testOutputDir,
        overwrite: "force",
      });

      expect(copiedFiles.length).toBeGreaterThan(0);

      const content = readFileSync(copiedFiles[0], "utf-8");
      // Should not start with JSDoc comment
      expect(content.trimStart().startsWith("/**")).toBe(false);
    });

    it("should handle @react/ prefix in component name", async () => {
      const copiedFiles = await useCommand({
        component: "@react/changelog",
        path: testOutputDir,
        overwrite: "force",
      });

      expect(copiedFiles.length).toBeGreaterThan(0);
    });

    it("should return array of copied file paths", async () => {
      const copiedFiles = await useCommand({
        component: "changelog",
        path: testOutputDir,
        overwrite: "force",
      });

      expect(Array.isArray(copiedFiles)).toBe(true);
      expect(copiedFiles.every((f) => typeof f === "string")).toBe(true);
      expect(copiedFiles.every((f) => existsSync(f))).toBe(true);
    });
  });
});
