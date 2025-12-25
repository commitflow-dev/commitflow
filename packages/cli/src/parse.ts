#!/usr/bin/env node
/**
 * commitflow-parse - Parse git log into JSON Lines
 *
 * Unix Philosophy:
 * - Read from stdin OR --cwd
 * - Write to stdout ONLY
 * - Logs to stderr
 * - Zero dependencies on git commands format
 */

import { spawn } from 'child_process';
import { Readable } from 'stream';

interface ParseOptions {
  cwd?: string;
  since?: string;
  until?: string;
  author?: string;
}

// Git log format: hash|author|email|timestamp|message
const GIT_FORMAT = '%H|%an|%ae|%ct|%s';

export function buildGitArgs(options: ParseOptions): string[] {
  const args = [
    'log',
    `--format=${GIT_FORMAT}`,
  ];

  if (options.since) args.push(`--since=${options.since}`);
  if (options.until) args.push(`--until=${options.until}`);
  if (options.author) args.push(`--author=${options.author}`);

  return args;
}

export function parseLine(line: string): object | null {
  try {
    const [hash, author, email, timestamp, message] = line.split('|');
    return {
      hash,
      author,
      email,
      timestamp: parseInt(timestamp, 10),
      message,
    };
  } catch {
    return null; // Silent skip malformed lines
  }
}

async function parseGitLog(options: ParseOptions): Promise<void> {
  const args = buildGitArgs(options);

  const git = spawn('git', args, {
    cwd: options.cwd || process.cwd(),
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  // Redirect git stderr to our stderr (Silence is Golden)
  git.stderr.pipe(process.stderr);

  const stdout = Readable.from(git.stdout);

  for await (const line of stdout) {
    const commit = parseLine(line.toString().trim());
    if (commit) {
      console.log(JSON.stringify(commit)); // stdout ONLY
    }
  }

  await new Promise((resolve, reject) => {
    git.on('close', resolve);
    git.on('error', reject);
  });
}

// CLI interface
async function main() {
  const args = process.argv.slice(2);
  const options: ParseOptions = {};

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--cwd' && args[i + 1]) {
      options.cwd = args[++i];
    } else if (arg === '--since' && args[i + 1]) {
      options.since = args[++i];
    } else if (arg === '--until' && args[i + 1]) {
      options.until = args[++i];
    } else if (arg === '--author' && args[i + 1]) {
      options.author = args[++i];
    } else if (arg === '--help') {
      console.error('Usage: commitflow-parse [options]');
      console.error('  --cwd <path>     Repository path');
      console.error('  --since <date>   Git date format');
      console.error('  --until <date>   Git date format');
      console.error('  --author <name>  Filter by author');
      console.error('');
      console.error('Examples:');
      console.error('  commitflow-parse --cwd . --since "30 days ago"');
      console.error('  git log --format="%H|%an|%ae|%ct|%s" | commitflow-parse');
      process.exit(0);
    }
  }

  try {
    await parseGitLog(options);
  } catch (error) {
    console.error(`commitflow-parse: ${error}`); // stderr ONLY
    process.exit(1);
  }
}

main();
