/**
 * changelogState.ts - Manage .commitflow state file
 *
 * Unix Philosophy:
 * - Simple text-based state file
 * - Human-readable format
 * - Scriptable operations
 */

import { readFileSync, writeFileSync, existsSync } from "fs";
import { join } from "path";

export interface ChangelogState {
  lastGeneratedHash: string; // Latest commit hash in last changelog
  generatedAt: number; // Unix timestamp
}

const STATE_FILENAME = ".commitflow";

/**
 * Get state file path
 */
export function getStatePath(cwd: string = process.cwd()): string {
  return join(cwd, STATE_FILENAME);
}

/**
 * Read state file, return null if not exists
 */
export function readState(cwd: string = process.cwd()): ChangelogState | null {
  const path = getStatePath(cwd);

  if (!existsSync(path)) {
    return null;
  }

  try {
    const content = readFileSync(path, "utf-8");
    const lines = content.trim().split("\n");

    if (lines.length < 2) {
      return null;
    }

    const hash = lines[0].trim();
    const timestamp = parseInt(lines[1].trim(), 10);

    // Validate the parsed data
    if (!hash || isNaN(timestamp)) {
      return null;
    }

    return {
      lastGeneratedHash: hash,
      generatedAt: timestamp,
    };
  } catch {
    return null;
  }
}

/**
 * Write state file
 */
export function writeState(
  state: ChangelogState,
  cwd: string = process.cwd(),
): void {
  const path = getStatePath(cwd);
  const content = `${state.lastGeneratedHash}\n${state.generatedAt}\n`;
  writeFileSync(path, content, "utf-8");
}

/**
 * Update state with new latest hash
 */
export function updateState(
  latestHash: string,
  cwd: string = process.cwd(),
): void {
  writeState(
    {
      lastGeneratedHash: latestHash,
      generatedAt: Math.floor(Date.now() / 1000),
    },
    cwd,
  );
}

/**
 * Reset state with specific commit hash
 */
export function resetState(
  fromHash: string,
  cwd: string = process.cwd(),
): void {
  writeState(
    {
      lastGeneratedHash: fromHash,
      generatedAt: Math.floor(Date.now() / 1000),
    },
    cwd,
  );
}

/**
 * Filter commits to only include new ones since state
 * Returns commits to process and the latest hash
 */
export function filterNewCommits(
  commits: Array<{ hash: string }>,
  state: ChangelogState | null,
): {
  newCommits: Array<{ hash: string }>;
  latestHash: string | null;
  foundStateHash: boolean;
} {
  if (!state) {
    // No state, process all commits
    return {
      newCommits: commits,
      latestHash: commits[commits.length - 1]?.hash || null,
      foundStateHash: false,
    };
  }

  // Find where state hash is in commits
  const stateIndex = commits.findIndex(
    (c) => c.hash === state.lastGeneratedHash,
  );

  if (stateIndex === -1) {
    // State hash not found, process all
    return {
      newCommits: commits,
      latestHash: commits[commits.length - 1]?.hash || null,
      foundStateHash: false,
    };
  }

  // Return commits after state hash
  const newCommits = commits.slice(stateIndex + 1);
  return {
    newCommits,
    latestHash: commits[commits.length - 1]?.hash || state.lastGeneratedHash,
    foundStateHash: true,
  };
}
