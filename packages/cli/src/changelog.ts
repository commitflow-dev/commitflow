/**
 * changelog.ts - Generate customer-facing product update logs
 *
 * Transforms stats.json into user-friendly changelog using AI
 *
 * Unix Philosophy:
 * - Read stats.json from stdin or file
 * - Write changelog.json to stdout or file
 * - Track state via .commitflow file for incremental generation
 * - Support --reset flag with confirmation for state reset
 */

import { readFileSync, existsSync } from "fs";
import { createInterface } from "readline";
import { join } from "path";
import type { ContributionData } from "@commitflow/shared";
import * as State from "./changelogState.js";

export interface ChangelogOptions {
  input?: string; // stats.json path
  output?: string; // changelog.json path
  endpoint?: string; // API endpoint
  apiKey?: string; // API key
  model?: string; // Model name
  prompt?: string; // Custom prompt
  concurrency?: number; // Concurrent API requests
  reset?: string; // Reset state from specific commit hash
  force?: boolean; // Skip confirmation for reset
  cwd?: string; // Working directory
}

export interface WeekData {
  startDate: string; // ISO date string
  endDate: string;
  commits: Array<{
    hash: string;
    message: string;
    author: string;
    timestamp: number;
    additions: number;
    deletions: number;
  }>;
  stats: {
    commitsCount: number;
    contributorsCount: number;
    filesChangedCount: number;
    additions: number;
    deletions: number;
  };
}

export interface ChangelogWeek {
  startDate: string;
  endDate: string;
  summary: string; // AI-generated summary
  stats: {
    commitsCount: number;
    contributorsCount: number;
    filesChangedCount: number;
    additions: number;
    deletions: number;
  };
  commits: string[]; // List of commit hashes
}

export interface ChangelogData {
  metadata: {
    generatedAt: number;
    weeksCount: number;
    totalCommits: number;
    dateRange: {
      start: number;
      end: number;
    };
  };
  weeks: ChangelogWeek[];
  prompt: string;
}

/**
 * Get week number from date using ISO 8601 standard
 */
export function getWeekKey(date: Date): string {
  const d = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()),
  );
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(
    ((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7,
  );
  return `${d.getUTCFullYear()}-W${weekNo.toString().padStart(2, "0")}`;
}

/**
 * Get week start and end dates
 */
export function getWeekBounds(
  year: number,
  weekNum: number,
): { start: Date; end: Date } {
  const firstDayOfYear = new Date(year, 0, 1);
  const daysOffset = (weekNum - 1) * 7 - firstDayOfYear.getDay();
  const start = new Date(year, 0, 1 + daysOffset);
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  return { start, end };
}

/**
 * Aggregate commits by week
 */
export function aggregateByWeek(data: ContributionData): WeekData[] {
  const weeks = new Map<string, WeekData>();

  for (const [date, authors] of Object.entries(data.contributions)) {
    const dateObj = new Date(date);
    const weekKey = getWeekKey(dateObj);
    const [year, weekNum] = weekKey.split("-W").map(Number);
    const bounds = getWeekBounds(year, weekNum);

    if (!weeks.has(weekKey)) {
      weeks.set(weekKey, {
        startDate: bounds.start.toISOString().split("T")[0],
        endDate: bounds.end.toISOString().split("T")[0],
        commits: [],
        stats: {
          commitsCount: 0,
          contributorsCount: 0,
          filesChangedCount: 0,
          additions: 0,
          deletions: 0,
        },
      });
    }

    const week = weeks.get(weekKey)!;
    const contributors = new Set<string>();
    const weekFiles = new Set<string>();

    for (const [author, authorData] of Object.entries(authors)) {
      contributors.add(author);

      for (const commit of authorData.commits) {
        week.commits.push({
          hash: commit.hash,
          message: commit.message,
          author: commit.author,
          timestamp: commit.timestamp,
          additions: commit.additions || 0,
          deletions: commit.deletions || 0,
        });
        week.stats.additions += commit.additions || 0;
        week.stats.deletions += commit.deletions || 0;
        (commit.files || []).forEach((f) => weekFiles.add(f));
      }

      week.stats.commitsCount += authorData.count;
      authorData.files.forEach((f: string) => weekFiles.add(f));
    }

    week.stats.contributorsCount = contributors.size;
    week.stats.filesChangedCount = weekFiles.size;
  }

  return Array.from(weeks.values()).sort((a, b) =>
    a.startDate.localeCompare(b.startDate),
  );
}

/**
 * Default prompt for AI generation
 */
export const DEFAULT_PROMPT = `You are a product changelog writer. Transform the weekly git commit data into a customer-facing update summary.

**Design Philosophy:**
- Abundant whitespace (use multiple short paragraphs)
- Clear hierarchy (lead → details → impact)
- Extreme simplicity (one-line hooks, bullet points)
- Visual balance (use quotes for emphasis)

**Output Structure (Multi-Paragraph Markdown):**

Line 1: **Bold headline** (what changed, 5-8 words)
Line 2: Empty line
Line 3: Short paragraph (why it matters, 1-2 sentences)
Line 4: Empty line
Line 5: Optional bullet list or quote block

**Example Perfect Summary:**

Improved **app performance** and **reliability**.

Optimized database queries to reduce load times. Pages now load **2x faster** and the app feels snappier.

> **Impact:** Users will notice smoother scrolling and quicker page transitions.

**Another Example:**

Added **dark mode** support.

Users can now switch between light and dark themes. The dark mode reduces eye strain in low-light environments and saves battery on OLED screens.

- Auto-detects system preference
- Manual toggle in settings
- Smooth 300ms transitions

**Writing Rules:**
- Avoid technical jargon and leak any internal implementation details, api keys, secrets, etc.
- Use simple language
- Use **bold** for key features and benefits (NOT entire sentences)
- Use backticks for technical terms: \`<Component>\`, \`API\`, \`database\`
- Keep paragraphs under 20 words
- Use bullet points for 3+ related items
- Use quote blocks for user impact statements
- NO nested bullets (single level only)
- NO multiple headings (one bold headline is enough)

**Anti-Patterns (Avoid These):**
❌ "Fixed a bug where the application would crash when users attempted to upload files that were larger than 10MB in size"
❌ "Refactored the authentication and authorization layers to improve security"
❌ Long paragraphs without line breaks
❌ Use any emoji
❌ We are using Typescript and React ....

Format your response as JSON only, no additional text:
{
  "summary": "Your structured Markdown summary here"
}`;

/**
 * Call AI API to generate summary with retry logic
 * Returns summary and accumulated token usage
 */
export async function generateSummary(
  weekData: WeekData,
  endpoint: string,
  apiKey: string,
  model: string,
  prompt: string,
  timeout: number = 60000,
  maxRetries: number = 3,
): Promise<{
  summary: string;
  tokens: { prompt: number; completion: number; total: number };
}> {
  let lastError: Error | null = null;
  let totalTokens = { prompt: 0, completion: 0, total: 0 };

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const result = await generateSummaryOnce(
        weekData,
        endpoint,
        apiKey,
        model,
        prompt,
        timeout,
      );
      return result;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      if (attempt < maxRetries) {
        // Exponential backoff: 1s, 2s, 4s
        const backoffDelay = Math.pow(2, attempt - 1) * 1000;
        console.error(
          `  ! Attempt ${attempt}/${maxRetries} failed: ${lastError.message}`,
        );
        console.error(`  ! Retrying in ${backoffDelay / 1000}s...`);
        await new Promise((resolve) => setTimeout(resolve, backoffDelay));
      }
    }
  }

  // All retries failed
  throw new Error(
    `Failed after ${maxRetries} attempts: ${lastError?.message || "Unknown error"}`,
  );
}

/**
 * Extract filename from full path for token efficiency
 */
function extractFilename(filepath: string): string {
  // For display purposes, show only filename and immediate parent dir
  const parts = filepath.split("/");
  if (parts.length <= 2) return filepath;
  return ".../" + parts.slice(-2).join("/");
}

/**
 * Single API call to generate summary
 * Returns summary and token usage
 */
async function generateSummaryOnce(
  weekData: WeekData,
  endpoint: string,
  apiKey: string,
  model: string,
  prompt: string,
  timeout: number,
): Promise<{
  summary: string;
  tokens: { prompt: number; completion: number; total: number };
}> {
  const messages = [
    {
      role: "system",
      content: prompt,
    },
    {
      role: "user",
      content: JSON.stringify(
        {
          stats: weekData.stats,
          commits: weekData.commits.map((c) => ({
            message: c.message,
          })),
        },
        null,
        2,
      ),
    },
  ];

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.7,
        max_tokens: 10000,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `API request failed: ${response.status} ${response.statusText}\n${errorText}`,
      );
    }

    const result = await response.json();

    // Support both OpenAI (content) and Zhipu AI (reasoning_content) formats
    const message = result.choices?.[0]?.message;
    const content = message?.content || message?.reasoning_content;

    if (!content) {
      console.error("  ! Raw API response:", JSON.stringify(result, null, 2));
      throw new Error(
        `Invalid API response: missing content. Response structure: ${JSON.stringify(result)}`,
      );
    }

    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("AI response did not contain valid JSON");
    }

    const parsed = JSON.parse(jsonMatch[0]);

    // Extract token usage if available
    const usage = result.usage;
    const tokens = {
      prompt: usage?.prompt_tokens || 0,
      completion: usage?.completion_tokens || 0,
      total: usage?.total_tokens || 0,
    };

    return {
      summary: parsed.summary || content,
      tokens,
    };
  } catch (error) {
    clearTimeout(timeoutId);
    if (error instanceof Error) {
      if (error.name === "AbortError") {
        throw new Error(`API request timeout after ${timeout}ms`);
      }
      throw error;
    }
    throw new Error("Unknown error during API request");
  }
}

/**
 * Filter changelog data to only include new commits since state
 */
export function filterChangelogData(
  data: ContributionData,
  state: State.ChangelogState | null,
): ContributionData {
  if (!state) {
    return data;
  }

  const filteredContributions: Record<string, Record<string, any>> = {};
  let hasNewCommits = false;

  for (const [date, authors] of Object.entries(data.contributions)) {
    const filteredAuthors: Record<string, any> = {};

    for (const [author, authorData] of Object.entries(authors)) {
      const filteredCommits = authorData.commits.filter(
        (c: any) => c.timestamp > state.generatedAt,
      );

      if (filteredCommits.length > 0) {
        hasNewCommits = true;
        filteredAuthors[author] = {
          ...authorData,
          commits: filteredCommits,
          count: filteredCommits.length,
        };
      }
    }

    if (Object.keys(filteredAuthors).length > 0) {
      filteredContributions[date] = filteredAuthors;
    }
  }

  if (!hasNewCommits) {
    return data;
  }

  return {
    ...data,
    contributions: filteredContributions,
  };
}

/**
 * Generate changelog with AI
 * Returns changelog data and token usage statistics
 */
export async function generateChangelog(
  data: ContributionData,
  options: ChangelogOptions = {},
): Promise<{
  changelog: ChangelogData;
  tokens: { prompt: number; completion: number; total: number };
}> {
  const {
    endpoint = "https://api.openai.com/v1/chat/completions",
    apiKey = process.env.OPENAI_API_KEY || "",
    model = "gpt-4o-mini",
    prompt = DEFAULT_PROMPT,
  } = options;

  if (!apiKey) {
    throw new Error(
      "API key is required. Provide via --api-key or OPENAI_API_KEY environment variable",
    );
  }

  // Aggregate by week
  const weeksData = aggregateByWeek(data);
  const weeks: ChangelogWeek[] = [];
  let totalTokens = { prompt: 0, completion: 0, total: 0 };

  // Generate summaries serially with progress
  for (let i = 0; i < weeksData.length; i++) {
    const weekData = weeksData[i];
    const weekKey = weekData.startDate;

    // Show progress
    console.error(`[${i + 1}/${weeksData.length}] ${weekKey}`);

    const result = await generateSummary(
      weekData,
      endpoint,
      apiKey,
      model,
      prompt,
    );

    // Accumulate token counts
    totalTokens.prompt += result.tokens.prompt;
    totalTokens.completion += result.tokens.completion;
    totalTokens.total += result.tokens.total;

    weeks.push({
      startDate: weekData.startDate,
      endDate: weekData.endDate,
      summary: result.summary,
      stats: weekData.stats,
      commits: weekData.commits.map((c) => c.hash.slice(0, 8)),
    });
  }

  const metadata = {
    generatedAt: Math.floor(Date.now() / 1000),
    weeksCount: weeks.length,
    totalCommits: weeks.reduce((sum, w) => sum + w.stats.commitsCount, 0),
    dateRange: data.dateRange,
  };

  return {
    changelog: {
      metadata,
      weeks,
      prompt,
    },
    tokens: totalTokens,
  };
}

/**
 * Merge existing changelog with new changelog data
 * Recalculates metadata based on all merged weeks
 */
export function mergeChangelogs(
  existingChangelog: ChangelogData,
  newChangelog: ChangelogData,
): ChangelogData {
  const mergedWeeks = [...existingChangelog.weeks, ...newChangelog.weeks];
  
  // Recalculate metadata based on all merged weeks
  const totalCommits = mergedWeeks.reduce((sum, w) => sum + w.stats.commitsCount, 0);
  
  // Find overall date range from merged weeks
  const allDates = mergedWeeks.flatMap(w => [
    new Date(w.startDate).getTime() / 1000,
    new Date(w.endDate).getTime() / 1000
  ]);
  const minDate = Math.min(...allDates);
  const maxDate = Math.max(...allDates);
  
  return {
    ...newChangelog,
    weeks: mergedWeeks,
    metadata: {
      generatedAt: Math.floor(Date.now() / 1000),
      weeksCount: mergedWeeks.length,
      totalCommits,
      dateRange: {
        start: minDate,
        end: maxDate,
      },
    },
  };
}


/**
 * Load stats.json from file
 */
export function loadStatsData(path: string): ContributionData {
  if (!existsSync(path)) {
    throw new Error(`stats.json not found at: ${path}`);
  }

  const content = readFileSync(path, "utf-8");
  return JSON.parse(content) as ContributionData;
}

/**
 * Get latest commit hash from stats data
 */
export function getLatestHash(data: ContributionData): string | null {
  let latestHash: string | null = null;
  let latestTime = 0;

  for (const authors of Object.values(data.contributions)) {
    for (const authorData of Object.values(authors)) {
      for (const commit of authorData.commits) {
        if (commit.timestamp > latestTime) {
          latestTime = commit.timestamp;
          latestHash = commit.hash;
        }
      }
    }
  }

  return latestHash;
}

/**
 * Prompt user for confirmation
 */
function promptConfirmation(message: string): Promise<boolean> {
  const rl = createInterface({
    input: process.stdin,
    output: process.stderr,
  });

  return new Promise((resolve) => {
    rl.question(`${message} (yes/no): `, (answer) => {
      rl.close();
      resolve(answer.toLowerCase() === "yes" || answer.toLowerCase() === "y");
    });
  });
}

/**
 * Main entry point for changelog command
 */
export async function changelogCommand(options: ChangelogOptions = {}) {
  const cwd = options.cwd || process.cwd();
  const {
    input = join(cwd, "stats.json"),
    output = join(cwd, "changelog.json"),
    reset,
    force = false,
  } = options;

  // Handle --reset flag
  if (reset) {
    const currentState = State.readState(cwd);

    if (currentState && !force) {
      const confirmed = await promptConfirmation(
        `Reset changelog state from commit ${currentState.lastGeneratedHash} to ${reset}? This will regenerate all changelogs from the new starting point.`,
      );

      if (!confirmed) {
        console.error("commitflow: reset cancelled");
        process.exit(0);
      }
    }

    State.resetState(reset, cwd);
    console.error(`commitflow: state reset to commit ${reset}`);
  }

  // Read current state
  const currentState = State.readState(cwd);

  // Load stats data
  console.error(`commitflow: reading ${input}`);
  const fullData = loadStatsData(input);

  // Get latest commit hash
  const latestHash = getLatestHash(fullData);

  if (!latestHash) {
    console.error("commitflow: no commits found in stats.json");
    process.exit(1);
  }

  // Check if there are new commits
  if (currentState) {
    if (currentState.lastGeneratedHash === latestHash) {
      console.error("commitflow: no new commits since last generation");
      console.error(
        `commitflow: last generated: ${currentState.lastGeneratedHash}`,
      );
      process.exit(0);
    }
    console.error(
      `commitflow: incremental generation from ${currentState.lastGeneratedHash}`,
    );
  } else {
    console.error("commitflow: full generation (no previous state)");
  }

  // Filter data to only include new commits
  const data = filterChangelogData(fullData, currentState);

  // Check if we have any data after filtering
  const hasCommits = Object.values(data.contributions).some((authors) =>
    Object.values(authors).some((a) => a.commits.length > 0),
  );

  if (!hasCommits) {
    console.error("commitflow: no new commits to process");
    process.exit(0);
  }

  console.error(
    `commitflow: processing ${data.metadata?.totalCommits || 0} new commits`,
  );

  // Generate changelog
  console.error(`commitflow: generating changelog with AI`);
  let result: {
    changelog: ChangelogData;
    tokens: { prompt: number; completion: number; total: number };
  };
  try {
    result = await generateChangelog(data, options);
  } catch (error) {
    console.error(`commitflow: fatal error during generation`);
    console.error(
      `  ${error instanceof Error ? error.message : String(error)}`,
    );
    console.error(`commitflow: state was NOT updated (no changes saved)`);
    process.exit(1);
    return; // unreachable but for type safety
  }
  console.error(
    `commitflow: generated ${result.changelog.weeks.length} weeks of updates`,
  );

  // Output token usage
  console.error(
    `commitflow: tokens used: ${result.tokens.total} ` +
      `(prompt: ${result.tokens.prompt}, completion: ${result.tokens.completion})`,
  );

  // Load existing changelog if exists
  let existingChangelog: ChangelogData | null = null;
  if (existsSync(output) && currentState) {
    try {
      const content = readFileSync(output, "utf-8");
      existingChangelog = JSON.parse(content) as ChangelogData;
      console.error(`commitflow: merging with existing changelog`);
    } catch {
      console.error(`commitflow: warning: failed to read existing changelog`);
    }
  }

  // Merge changelogs
  let finalChangelog = result.changelog;
  if (existingChangelog) {
    finalChangelog = mergeChangelogs(existingChangelog, result.changelog);
  }

  // Write output
  const { writeFile } = await import("fs/promises");
  await writeFile(output, JSON.stringify(finalChangelog, null, 2), "utf-8");
  console.error(`commitflow: wrote ${output}`);

  // Update state (only after successful completion)
  if (latestHash) {
    State.updateState(latestHash, cwd);
    console.error(`commitflow: state updated to ${latestHash}`);
  }
}
