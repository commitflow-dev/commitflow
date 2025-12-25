#!/usr/bin/env node
/**
 * commitflow - Git contribution flow analyzer
 *
 * Unix Philosophy:
 * - Do ONE thing well: transform git log → visualization data
 * - Read from git repository
 * - Write to stdout (JSON format)
 * - Silent: only data to stdout, logs to stderr
 */

import { spawn } from "child_process";
import { createInterface } from "readline";
import { createServer } from "net";

interface Options {
  cwd?: string;
  since?: string;
  until?: string;
  author?: string;
  format?: "json" | "jsonl";
}

interface Commit {
  hash: string;
  author: string;
  email: string;
  timestamp: number;
  message: string;
  additions?: number;
  deletions?: number;
  files?: string[];
}

export function timestampToDate(ts: number): string {
  return new Date(ts * 1000).toISOString().split("T")[0];
}

/**
 * Parse a numstat block and accumulate stats
 * @internal Exported for testing
 */
export function parseNumstatBlock(lines: string[]): {
  additions: number;
  deletions: number;
  files: string[];
} {
  let additions = 0;
  let deletions = 0;
  const files: string[] = [];

  for (const line of lines) {
    if (!line.trim()) continue;

    const parts = line.split("\t");
    if (parts.length >= 3) {
      const added = parseInt(parts[0], 10);
      const deleted = parseInt(parts[1], 10);
      const file = parts[2];

      if (!isNaN(added)) additions += added;
      if (!isNaN(deleted)) deletions += deleted;
      files.push(file);
    }
  }

  return { additions, deletions, files };
}

/**
 * Parse numstat output from string (backward-compatible wrapper)
 * @deprecated Use parseNumstatBlock for new code
 */
export function parseNumstat(output: string): {
  additions: number;
  deletions: number;
  files: string[];
} {
  return parseNumstatBlock(output.split("\n"));
}

/**
 * Parse git log with numstat in a SINGLE git command
 * This is the optimized version - O(1) process spawns instead of O(n)
 *
 * Format: Each commit starts with "COMMIT|hash|author|email|timestamp|message"
 * followed by numstat lines, then empty line
 */
async function parseGitLogWithStats(options: Options): Promise<Commit[]> {
  // Use special prefix to distinguish commit lines from numstat lines
  const args = ["log", `--format=COMMIT|%H|%an|%ae|%ct|%s`, "--numstat"];

  if (options.since) args.push(`--since=${options.since}`);
  if (options.until) args.push(`--until=${options.until}`);
  if (options.author) args.push(`--author=${options.author}`);

  const cwd = options.cwd || process.cwd();

  const git = spawn("git", args, {
    cwd,
    stdio: ["ignore", "pipe", "pipe"],
  });

  git.stderr.pipe(process.stderr);

  const commits: Commit[] = [];
  let currentCommit: Commit | null = null;
  let currentNumstatLines: string[] = [];

  const rl = createInterface({ input: git.stdout });

  for await (const line of rl) {
    const trimmed = line.trim();

    if (trimmed.startsWith("COMMIT|")) {
      // Save previous commit if exists
      if (currentCommit) {
        const stats = parseNumstatBlock(currentNumstatLines);
        commits.push({
          ...currentCommit,
          ...stats,
        });
      }

      // Parse new commit line
      const parts = trimmed.slice(7).split("|"); // Remove "COMMIT|" prefix
      if (parts.length >= 5) {
        const [hash, author, email, timestamp, ...messageParts] = parts;
        const ts = parseInt(timestamp, 10);
        if (!isNaN(ts)) {
          currentCommit = {
            hash,
            author,
            email,
            timestamp: ts,
            message: messageParts.join("|"), // Handle messages with pipes
          };
          currentNumstatLines = [];
        }
      }
    } else if (trimmed && currentCommit) {
      // Numstat line
      currentNumstatLines.push(trimmed);
    }
  }

  // Don't forget the last commit
  if (currentCommit) {
    const stats = parseNumstatBlock(currentNumstatLines);
    commits.push({
      ...currentCommit,
      ...stats,
    });
  }

  await new Promise((resolve, reject) => {
    git.on("close", resolve);
    git.on("error", reject);
  });

  return commits;
}

export function aggregate(commits: Commit[], repo: string) {
  const contributions: Record<string, Record<string, any>> = {};
  const authors = new Set<string>();
  let minTime = Infinity;
  let maxTime = -Infinity;
  const allFiles = new Set<string>();

  for (const commit of commits) {
    const date = timestampToDate(commit.timestamp);
    const author = commit.author;

    if (!contributions[date]) {
      contributions[date] = {};
    }
    if (!contributions[date][author]) {
      contributions[date][author] = {
        count: 0,
        commits: [],
        additions: 0,
        deletions: 0,
        files: new Set<string>(),
      };
    }

    const dayAuthor = contributions[date][author];
    dayAuthor.count++;
    dayAuthor.commits.push(commit);
    dayAuthor.additions += commit.additions || 0;
    dayAuthor.deletions += commit.deletions || 0;
    (commit.files || []).forEach((f) => {
      dayAuthor.files.add(f);
      allFiles.add(f);
    });

    authors.add(author);
    minTime = Math.min(minTime, commit.timestamp);
    maxTime = Math.max(maxTime, commit.timestamp);
  }

  // Convert Sets to Arrays for JSON serialization
  for (const date in contributions) {
    for (const author in contributions[date]) {
      contributions[date][author].files = Array.from(
        contributions[date][author].files,
      );
    }
  }

  return {
    repo,
    dateRange: {
      start: minTime === Infinity ? 0 : minTime,
      end: maxTime === -Infinity ? 0 : maxTime,
    },
    contributions,
    authors: Array.from(authors).sort(),
    metadata: {
      totalCommits: commits.length,
      totalAuthors: authors.size,
      totalAdditions: commits.reduce((sum, c) => sum + (c.additions || 0), 0),
      totalDeletions: commits.reduce((sum, c) => sum + (c.deletions || 0), 0),
      totalFiles: allFiles.size,
      generatedAt: Math.floor(Date.now() / 1000),
    },
  };
}

// Check if a port is available
function isPortAvailable(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const server = createServer();

    server.once("error", () => {
      resolve(false);
    });

    server.once("listening", () => {
      server.close();
      resolve(true);
    });

    server.listen(port, "127.0.0.1");
  });
}

// Find an available port starting from the given port
export async function findAvailablePort(startPort: number): Promise<number> {
  let port = startPort;
  while (!(await isPortAvailable(port))) {
    port++;
    if (port > startPort + 100) {
      // Give up after 100 attempts
      throw new Error("No available port found");
    }
  }
  return port;
}

// Handle 'ui' subcommand by delegating to launchUI module
async function launchUI() {
  await (await import("./launchUI.js")).launchUI();
}

// Handle 'changelog' subcommand
async function handleChangelog(options: Record<string, string>) {
  const { changelogCommand } = await import("./changelog.js");
  await changelogCommand({
    input: options.input,
    output: options.output,
    endpoint: options.endpoint,
    apiKey: options["api-key"],
    model: options.model,
    prompt: options.prompt,
    concurrency: options.concurrency
      ? parseInt(options.concurrency, 10)
      : undefined,
    reset: options.reset,
    force: options.force !== undefined,
    cwd: options.cwd,
  });
}

// Handle 'use' subcommand
async function handleUse(args: string[]) {
  const component = args[1];

  // Handle --help flag
  if (!component || component === "--help" || component === "-h") {
    console.error(`Usage: commitflow use <component> [options]

Arguments:
  <component>           Component name (e.g., @react/changelog or changelog)

Options:
  --path <dir>          Output directory (default: ./src/components/ui)
  --overwrite <mode>    Conflict resolution: ask (default) | force | skip

Examples:
  # Copy Changelog component to your project
  commitflow use @react/changelog

  # Copy component to custom directory
  commitflow use @react/timeline --path ./components

  # Force overwrite existing files
  commitflow use @react/heatmap --overwrite force

  # Skip existing files without asking
  commitflow use @react/changelog --overwrite skip`);
    process.exit(0);
  }

  const options: Record<string, string> = {};
  for (let i = 2; i < args.length; i++) {
    if (
      args[i].startsWith("--") &&
      args[i + 1] &&
      !args[i + 1].startsWith("--")
    ) {
      const key = args[i].slice(2);
      options[key] = args[++i];
    }
  }

  const { useCommand } = await import("./use.js");
  const copiedFiles = await useCommand({
    component,
    path: options.path || "./src/components/ui",
    overwrite: (options.overwrite === "force" || options.overwrite === "skip"
      ? options.overwrite
      : "ask") as "ask" | "force" | "skip",
  });

  // Print copied file paths to stdout (one per line)
  copiedFiles.forEach((file) => console.log(file));
}

async function main() {
  const args = process.argv.slice(2);
  const options: Options = { format: "json" };

  // Handle 'ui' subcommand
  if (args[0] === "ui") {
    await launchUI();
    return;
  }

  // Handle 'changelog' subcommand
  if (args[0] === "changelog") {
    const options: Record<string, string> = {};
    for (let i = 1; i < args.length; i++) {
      if (
        args[i].startsWith("--") &&
        args[i + 1] &&
        !args[i + 1].startsWith("--")
      ) {
        const key = args[i].slice(2);
        options[key] = args[++i];
      }
    }
    await handleChangelog(options);
    return;
  }

  // Handle 'use' subcommand
  if (args[0] === "use") {
    await handleUse(args);
    return;
  }

  for (let i = 0; i < args.length; i++) {
    switch (args[i]) {
      case "--cwd":
        options.cwd = args[++i];
        break;
      case "--since":
        options.since = args[++i];
        break;
      case "--until":
        options.until = args[++i];
        break;
      case "--author":
        options.author = args[++i];
        break;
      case "--format":
        options.format = args[++i] as any;
        break;
      case "--help":
        console.error(`Usage: commitflow [command] [options]

Commands:
  ui               Launch web preview server
  changelog        Generate AI-powered product changelog
  use              Copy component source files to your project

Options:
  --cwd <path>      Repository path (default: current directory)
  --since <date>    Git date format (e.g., "30 days ago")
  --until <date>    Git date format
  --author <name>   Filter by author
  --format <fmt>    Output format: json (default) | jsonl

Changelog Options:
  --input <path>        Input stats.json path (default: ./stats.json)
  --output <path>       Output changelog.json path (default: ./changelog.json)
  --endpoint <url>      API endpoint (default: OpenAI)
  --api-key <key>       API key (or use OPENAI_API_KEY env var)
  --model <name>        Model name (default: gpt-4o-mini)
  --prompt <text>       Custom AI prompt
  --concurrency <num>   Concurrent API requests (default: 5)
  --reset <hash>        Reset state from specific commit hash (requires confirmation)
  --force               Skip confirmation for reset
  --cwd <path>          Working directory (default: current directory)

Use Options:
  <component>           Component name (e.g., @react/changelog or changelog)
  --path <dir>          Output directory (default: ./src/components/ui)
  --overwrite <mode>    Conflict resolution: ask (default) | force | skip

Examples:
  # Generate contribution data with file statistics
  commitflow --since "90 days ago" > stats.json

  # Launch web preview (requires stats.json in current directory)
  commitflow ui

  # Generate customer-facing changelog
  commitflow changelog

  # Copy Changelog component to your project
  commitflow use @react/changelog

  # Copy component to custom directory
  commitflow use @react/timeline --path ./components

  # Force overwrite existing files
  commitflow use @react/heatmap --overwrite force

  # Skip existing files without asking
  commitflow use @react/changelog --overwrite skip

  # Generate changelog (incremental, skips already processed commits)
  commitflow changelog

  # Reset and regenerate from specific commit
  commitflow changelog --reset abc123

  # Reset without confirmation
  commitflow changelog --reset abc123 --force

  # Use custom API endpoint and model
  commitflow changelog --endpoint https://api.example.com/v1/chat/completions --api-key sk-xxx --model custom-model

  # Filter by author
  commitflow --author "Linus" > linus-stats.json

  # Output as JSON Lines (one commit per line)
  commitflow --format jsonl | jq '.additions'

Statistics included:
  - Files changed per commit
  - Lines added/deleted per commit
  - Daily aggregation of file changes
  - Author-level statistics`);
        process.exit(0);
    }
  }

  try {
    console.error("commitflow: parsing git log...");
    const commits = await parseGitLogWithStats(options);
    console.error(`commitflow: found ${commits.length} commits`);

    const repo = options.cwd || process.cwd();
    const data = aggregate(commits, repo);

    if (options.format === "jsonl") {
      for (const commit of commits) {
        console.log(JSON.stringify(commit));
      }
    } else {
      console.log(JSON.stringify(data, null, 2));
    }
  } catch (error) {
    console.error(`commitflow: ${error}`);
    process.exit(1);
  }
}

main();
