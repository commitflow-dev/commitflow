/**
 * use command tests
 *
 * Simple tests without external dependencies
 * Tests are run manually or with a test runner
 */

import {
  resolvePackagePath,
  loadComponentManifest,
  useCommand,
} from "./use.js";
import { tmpdir } from "os";
import { join } from "path";
import { mkdirSync, rmSync, existsSync, writeFileSync, readFileSync } from "fs";

// Mock readline for interactive prompts
async function mockUseCommand(options: any): Promise<string[]> {
  // Mock readline to always answer "yes"
  const originalCreateInterface = (await import("readline")).createInterface;

  (await import("readline")).createInterface = () =>
    ({
      question: (_: string, callback: (answer: string) => void) => {
        callback("yes");
      },
      close: () => {},
    }) as any;

  try {
    return await useCommand(options);
  } finally {
    // Restore original
    (await import("readline")).createInterface = originalCreateInterface as any;
  }
}

async function testResolvePackagePath() {
  console.log("Testing resolvePackagePath...");

  try {
    const path = resolvePackagePath("changelog");
    console.log("✓ Package path resolved:", path);
  } catch (error) {
    console.error("✗ resolvePackagePath failed:", error);
  }
}

async function testLoadComponentManifest() {
  console.log("\nTesting loadComponentManifest...");

  try {
    const packagePath = resolvePackagePath("changelog");
    const manifest = loadComponentManifest(packagePath, "changelog");

    console.log("✓ Manifest loaded:", {
      files: manifest.files,
      export: manifest.export,
      dependencies: manifest.dependencies,
    });
  } catch (error) {
    console.error("✗ loadComponentManifest failed:", error);
  }
}

async function testInvalidComponent() {
  console.log("\nTesting invalid component...");

  try {
    const packagePath = resolvePackagePath("changelog");
    loadComponentManifest(packagePath, "nonexistent");
    console.error("✗ Should have thrown error for invalid component");
  } catch (error) {
    console.log("✓ Correctly threw error:", (error as Error).message);
  }
}

async function testCopyFiles() {
  console.log("\nTesting file copy...");

  const tempDir = join(tmpdir(), `commitflow-test-${Date.now()}`);
  const testOutputDir = join(tempDir, "components", "ui");

  try {
    mkdirSync(testOutputDir, { recursive: true });

    const copiedFiles = await mockUseCommand({
      component: "changelog",
      path: testOutputDir,
      overwrite: "force",
    });

    console.log(`✓ Copied ${copiedFiles.length} file(s):`);
    copiedFiles.forEach((file) => {
      const exists = existsSync(file);
      console.log(`  ${exists ? "✓" : "✗"} ${file}`);
    });

    // Verify file contents
    if (copiedFiles.length > 0) {
      const firstFile = copiedFiles[0];
      const content = readFileSync(firstFile, "utf-8");
      console.log(
        `✓ File content preview (${firstFile}):`,
        content.substring(0, 100),
      );
    }
  } catch (error) {
    console.error("✗ File copy failed:", error);
  } finally {
    // Clean up
    if (existsSync(tempDir)) {
      rmSync(tempDir, { recursive: true, force: true });
    }
  }
}

async function testSkipExisting() {
  console.log("\nTesting skip existing files...");

  const tempDir = join(tmpdir(), `commitflow-test-${Date.now()}`);
  const testOutputDir = join(tempDir, "components", "ui");

  try {
    mkdirSync(testOutputDir, { recursive: true });

    // Create existing file
    const existingFile = join(testOutputDir, "Changelog.tsx");
    writeFileSync(existingFile, "// existing content", "utf-8");
    console.log("✓ Created existing file with custom content");

    const copiedFiles = await mockUseCommand({
      component: "changelog",
      path: testOutputDir,
      overwrite: "skip",
    });

    console.log(`✓ Copied ${copiedFiles.length} file(s) (skipped existing)`);

    // Verify original content preserved
    const content = readFileSync(existingFile, "utf-8");
    if (content === "// existing content") {
      console.log("✓ Original content preserved");
    } else {
      console.error("✗ Original content was overwritten");
    }
  } catch (error) {
    console.error("✗ Skip existing test failed:", error);
  } finally {
    // Clean up
    if (existsSync(tempDir)) {
      rmSync(tempDir, { recursive: true, force: true });
    }
  }
}

async function runAllTests() {
  console.log("=".repeat(60));
  console.log("CommitFlow use command - Manual Test Suite");
  console.log("=".repeat(60));

  await testResolvePackagePath();
  await testLoadComponentManifest();
  await testInvalidComponent();
  await testCopyFiles();
  await testSkipExisting();

  console.log("\n" + "=".repeat(60));
  console.log("Tests completed");
  console.log("=".repeat(60));
}

// Run tests if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runAllTests().catch(console.error);
}

export { runAllTests };
