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
import { existsSync, readFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import { platform } from "os";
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

function timestampToDate(ts: number): string {
  return new Date(ts * 1000).toISOString().split("T")[0];
}

function parseNumstat(output: string): {
  additions: number;
  deletions: number;
  files: string[];
} {
  const lines = output.split("\n");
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

async function getCommitStats(
  hash: string,
  cwd: string,
): Promise<{ additions: number; deletions: number; files: string[] }> {
  return new Promise((resolve, reject) => {
    const git = spawn("git", ["show", "--numstat", "--format=", hash], {
      cwd,
      stdio: ["ignore", "pipe", "pipe"],
    });

    let stdout = "";

    git.stdout.on("data", (data) => {
      stdout += data.toString();
    });

    git.on("close", (code) => {
      if (code === 0) {
        resolve(parseNumstat(stdout));
      } else {
        resolve({ additions: 0, deletions: 0, files: [] });
      }
    });

    git.on("error", reject);
  });
}

async function parseGitLog(options: Options): Promise<Commit[]> {
  const args = ["log", `--format=%H|%an|%ae|%ct|%s`];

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
  const rl = createInterface({ input: git.stdout });

  for await (const line of rl) {
    const parts = line.trim().split("|");
    if (parts.length >= 5) {
      const [hash, author, email, timestamp, message] = parts;
      const ts = parseInt(timestamp, 10);
      if (!isNaN(ts)) {
        commits.push({
          hash,
          author,
          email,
          timestamp: ts,
          message,
        });
      }
    }
  }

  await new Promise((resolve, reject) => {
    git.on("close", resolve);
    git.on("error", reject);
  });

  // Fetch stats for each commit (parallel for performance)
  const statsPromises = commits.map(async (commit) => {
    const stats = await getCommitStats(commit.hash, cwd);
    return { ...commit, ...stats };
  });

  return Promise.all(statsPromises);
}

function aggregate(commits: Commit[], repo: string) {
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

async function main() {
  const args = process.argv.slice(2);
  const options: Options = { format: "json" };

  // Handle 'ui' subcommand
  if (args[0] === "ui") {
    await launchUI();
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

Options:
  --cwd <path>      Repository path (default: current directory)
  --since <date>    Git date format (e.g., "30 days ago")
  --until <date>    Git date format
  --author <name>   Filter by author
  --format <fmt>    Output format: json (default) | jsonl

Examples:
  # Generate contribution data with file statistics
  commitflow --since "90 days ago" > stats.json

  # Launch web preview (requires stats.json in current directory)
  commitflow ui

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
    const commits = await parseGitLog(options);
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
