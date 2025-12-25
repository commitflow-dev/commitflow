/**
 * use command - Copy component source files to user project
 *
 * Unix Philosophy:
 * - Do ONE thing well: copy source files from package to project
 * - Read component manifest from package
 * - Write files to user-specified directory
 * - Interactive conflict resolution (yes/no prompts)
 * - Silent by default: only copied file paths to stdout
 */

import { existsSync, readFileSync, mkdirSync, writeFileSync } from "fs";
import { dirname, join, basename, relative } from "path";
import { createInterface } from "readline";
import { fileURLToPath } from "url";

/**
 * Component manifest structure
 */
interface ComponentManifest {
  files: string[];
  export: string;
  dependencies: string[];
}

interface ComponentsJson {
  [componentName: string]: ComponentManifest;
}

/**
 * Use command options
 */
export interface UseOptions {
  component: string; // e.g., "@react/changelog" or "changelog"
  path: string; // Output directory path
  overwrite: "ask" | "force" | "skip"; // Conflict resolution strategy
}

/**
 * Resolve package directory from component name
 */
export function resolvePackagePath(component: string): string {
  // Extract component name from "@react/changelog" or "changelog"
  const componentName = component.replace(/^@react\//, "");

  try {
    // Try to resolve from current working directory
    const packagePath = join(
      process.cwd(),
      "node_modules",
      "@commitflow",
      "react",
    );

    if (existsSync(packagePath)) {
      return packagePath;
    }

    // Fallback: resolve relative to this file (for development)
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = dirname(__filename);
    const devPath = join(__dirname, "../../react");

    if (existsSync(devPath)) {
      return devPath;
    }

    throw new Error(
      `Package @commitflow/react not found. Install it first: npm install @commitflow/react`,
    );
  } catch (error) {
    throw new Error(
      `Failed to resolve package: ${error instanceof Error ? error.message : error}`,
    );
  }
}

/**
 * Load component manifest from package
 */
export function loadComponentManifest(
  packagePath: string,
  componentName: string,
): ComponentManifest {
  const manifestPath = join(packagePath, "components.json");

  if (!existsSync(manifestPath)) {
    throw new Error(
      `components.json not found in ${packagePath}. Package may be corrupted.`,
    );
  }

  const manifestContent = readFileSync(manifestPath, "utf-8");
  const manifest: ComponentsJson = JSON.parse(manifestContent);

  const componentInfo = manifest[componentName];

  if (!componentInfo) {
    const availableComponents = Object.keys(manifest).join(", ");
    throw new Error(
      `Component "${componentName}" not found. Available: ${availableComponents}`,
    );
  }

  return componentInfo;
}

/**
 * Prompt user for yes/no confirmation
 */
function askYesNo(question: string): Promise<boolean> {
  const rl = createInterface({
    input: process.stdin,
    output: process.stderr, // Prompts go to stderr
  });

  return new Promise((resolve) => {
    rl.question(`${question} (yes/no): `, (answer) => {
      rl.close();
      const normalized = answer.trim().toLowerCase();
      resolve(normalized === "yes" || normalized === "y");
    });
  });
}

/**
 * Remove header comments from source code
 * Strips JSDoc-style comment blocks and single-line comments from the beginning
 */
function removeHeaderComments(content: string): string {
  const lines = content.split("\n");
  let startIndex = 0;

  // Skip JSDoc-style comment blocks at the beginning
  if (lines[startIndex]?.trim().startsWith("/**")) {
    while (startIndex < lines.length && !lines[startIndex]?.includes("*/")) {
      startIndex++;
    }
    startIndex++; // Skip the closing line
  }

  // Skip single-line comments at the beginning
  while (
    startIndex < lines.length &&
    lines[startIndex]?.trim().startsWith("//")
  ) {
    startIndex++;
  }

  // Skip empty lines after comments
  while (startIndex < lines.length && lines[startIndex]?.trim() === "") {
    startIndex++;
  }

  return lines.slice(startIndex).join("\n");
}

/**
 * Copy a single file from src to dest, removing header comments
 */
function copyFile(src: string, dest: string): void {
  mkdirSync(dirname(dest), { recursive: true });
  let content = readFileSync(src, "utf-8");

  // Remove header comments
  content = removeHeaderComments(content);

  writeFileSync(dest, content, "utf-8");
}

/**
 * Core use command implementation
 *
 * @param options - Use command options
 * @returns List of copied file paths
 */
export async function useCommand(options: UseOptions): Promise<string[]> {
  const { component, path, overwrite } = options;

  // Resolve package path
  const packagePath = resolvePackagePath(component);

  // Extract component name
  const componentName = component.replace(/^@react\//, "");

  // Load component manifest
  console.error(`Loading component manifest for ${componentName}...`);
  const componentInfo = loadComponentManifest(packagePath, componentName);

  // Copy files
  const copiedFiles: string[] = [];
  const skippedFiles: string[] = [];

  for (const file of componentInfo.files) {
    const src = join(packagePath, file);
    const destFileName = basename(file);
    const dest = join(path, destFileName);

    // Check if source file exists
    if (!existsSync(src)) {
      console.error(`Warning: Source file not found: ${src}`);
      continue;
    }

    // Conflict detection
    if (existsSync(dest)) {
      if (overwrite === "skip") {
        console.error(`Skipping existing file: ${dest}`);
        skippedFiles.push(dest);
        continue;
      }

      if (overwrite === "ask") {
        const shouldOverwrite = await askYesNo(
          `File exists: ${dest}. Overwrite?`,
        );
        if (!shouldOverwrite) {
          console.error(`Skipping: ${dest}`);
          skippedFiles.push(dest);
          continue;
        }
      }
      // If overwrite === "force", just copy without asking
    }

    // Copy file
    try {
      copyFile(src, dest);
      copiedFiles.push(dest);
      console.error(`Copied: ${dest}`);
    } catch (error) {
      console.error(
        `Error copying ${src} to ${dest}: ${error instanceof Error ? error.message : error}`,
      );
    }
  }

  // Print summary to stderr
  console.error(`\nCopied ${copiedFiles.length} file(s)`);
  if (skippedFiles.length > 0) {
    console.error(`Skipped ${skippedFiles.length} file(s)`);
  }

  // Return copied file paths (will be printed to stdout by caller)
  return copiedFiles;
}
