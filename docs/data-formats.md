# Data Format Specifications

## Overview

commitflow uses structured JSON formats for data exchange between CLI, React components, and changelog generation. All formats follow Unix principles: simple, text-based, and composable.

## Core Types

### GitCommit

Raw commit record with file statistics. Output from git log parser.

```typescript
interface GitCommit {
  hash: string;          // Full SHA-1 commit hash
  author: string;        // Author name
  email: string;         // Author email
  timestamp: number;     // Unix timestamp (seconds)
  message: string;       // Commit message (subject line)
  additions?: number;    // Total lines added in commit
  deletions?: number;    // Total lines deleted in commit
  files?: string[];      // List of file paths changed
}
```

**Example:**

```json
{
  "hash": "abc123def456789012345678901234567890abcd",
  "author": "Alice Johnson",
  "email": "alice@example.com",
  "timestamp": 1735104000,
  "message": "Add authentication middleware",
  "additions": 245,
  "deletions": 12,
  "files": ["src/auth/middleware.ts", "src/types.ts"]
}
```

---

### DailyContributions

Per-author daily contributions with file statistics.

```typescript
interface DailyContributions {
  count: number;              // Number of commits on this day
  commits: GitCommit[];       // All commits for this author on this day
  additions: number;          // Total lines added
  deletions: number;          // Total lines deleted
  files: string[];            // Unique files changed (deduplicated)
}
```

**Example:**

```json
{
  "count": 5,
  "commits": [
    {
      "hash": "abc123...",
      "author": "Alice",
      "email": "alice@example.com",
      "timestamp": 1735104000,
      "message": "Fix bug in parser",
      "additions": 10,
      "deletions": 5,
      "files": ["src/parser.ts"]
    }
  ],
  "additions": 234,
  "deletions": 56,
  "files": ["src/parser.ts", "src/ui.tsx", "README.md"]
}
```

---

### ContributionData

Aggregated contribution data output by the main CLI command.

```typescript
interface ContributionData {
  repo: string;              // Repository path
  dateRange: {
    start: number;           // Unix timestamp of earliest commit
    end: number;             // Unix timestamp of latest commit
  };
  contributions: Record<string, Record<string, DailyContributions>>;
  // Format: { "YYYY-MM-DD": { "Author Name": DailyContributions } }
  authors: string[];         // Sorted list of unique authors
  metadata?: {
    totalCommits: number;
    totalAuthors: number;
    totalAdditions: number;
    totalDeletions: number;
    totalFiles: number;      // Unique files changed across date range
    generatedAt: number;     // Unix timestamp of data generation
  };
}
```

**Example:**

```json
{
  "repo": "/Users/dev/projects/myapp",
  "dateRange": {
    "start": 1704067200,
    "end": 1735689600
  },
  "contributions": {
    "2024-12-25": {
      "Alice Johnson": {
        "count": 3,
        "commits": [
          {
            "hash": "abc123...",
            "author": "Alice Johnson",
            "email": "alice@example.com",
            "timestamp": 1735104000,
            "message": "Add dark mode toggle",
            "additions": 120,
            "deletions": 5,
            "files": ["src/ui/theme.tsx"]
          }
        ],
        "additions": 234,
        "deletions": 56,
        "files": ["src/ui/theme.tsx", "src/components/Button.tsx"]
      }
    }
  },
  "authors": ["Alice Johnson", "Bob Smith"],
  "metadata": {
    "totalCommits": 1234,
    "totalAuthors": 2,
    "totalAdditions": 45678,
    "totalDeletions": 12345,
    "totalFiles": 89,
    "generatedAt": 1735104000
  }
}
```

---

## Changelog Formats

### WeekData

Internal aggregation of commits by week (used during changelog generation).

```typescript
interface WeekData {
  startDate: string;         // ISO date string (YYYY-MM-DD)
  endDate: string;           // ISO date string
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
```

### WeekStats

Statistics object used in changelog components. This interface is defined in `Changelog.tsx` and used by both React components and data structures.

```typescript
interface WeekStats {
  commitsCount: number;        // Total commits in this week
  contributorsCount: number;   // Number of unique contributors
  filesChangedCount: number;   // Number of files changed
  additions: number;           // Lines added
  deletions: number;           // Lines deleted
}
```

### ChangelogWeek

Single week entry in final changelog output.

```typescript
interface ChangelogWeek {
  startDate: string;         // ISO date string (YYYY-MM-DD)
  endDate: string;           // ISO date string
  summary: string;           // AI-generated Markdown summary
  stats: WeekStats;          // Statistics object (see above)
  commits: string[];         // Short commit hashes (8 chars)
}
```

**Example:**

```json
{
  "startDate": "2024-12-23",
  "endDate": "2024-12-29",
  "summary": "**Improved app performance**.\n\nOptimized database queries reducing load times by 50%.\n\n> **Impact:** Pages now load 2x faster.",
  "stats": {
    "commitsCount": 15,
    "contributorsCount": 3,
    "filesChangedCount": 8,
    "additions": 456,
    "deletions": 123
  },
  "commits": ["abc12345", "def67890", "ghi13579"]
}
```

### ChangelogData

Complete changelog output file.

```typescript
interface ChangelogData {
  metadata: {
    generatedAt: number;     // Unix timestamp
    weeksCount: number;
    totalCommits: number;
    dateRange: {
      start: number;
      end: number;
    };
  };
  weeks: ChangelogWeek[];
  prompt: string;            // AI prompt used for generation
}
```

**Example:**

```json
{
  "metadata": {
    "generatedAt": 1735104000,
    "weeksCount": 4,
    "totalCommits": 67,
    "dateRange": {
      "start": 1704067200,
      "end": 1735689600
    }
  },
  "weeks": [
    {
      "startDate": "2024-12-23",
      "endDate": "2024-12-29",
      "summary": "**Added dark mode support**.\n\nUsers can now switch between light and dark themes automatically.",
      "stats": {
        "commitsCount": 15,
        "contributorsCount": 3,
        "filesChangedCount": 8,
        "additions": 456,
        "deletions": 123
      },
      "commits": ["abc12345", "def67890"]
    }
  ],
  "prompt": "You are a product changelog writer..."
}
```

---

## State Format

### ChangelogState

Simple text-based state file for incremental changelog generation (`.commitflow` file).

**Format:** Two-line plain text file

```
<commit-hash>
<unix-timestamp>
```

**Example:**

```
abc123def456789012345678901234567890abcd
1735104000
```

**Purpose:** Tracks the latest commit hash processed by changelog generation, enabling incremental updates without regenerating all summaries.

---

## Output Formats

### JSON (Default)

Full `ContributionData` object with pretty-printing (2-space indent).

**Usage:**

```bash
commitflow --since "90 days ago" > stats.json
```

### JSONL

Line-delimited JSON, one `GitCommit` per line. For streaming and pipeline processing.

**Usage:**

```bash
commitflow --format jsonl | jq '.additions'
```

**Example Output:**

```jsonl
{"hash":"abc123...","author":"Alice","timestamp":1735104000,...}
{"hash":"def456...","author":"Bob","timestamp":1735104060,...}
```

---

## Date Formats

### ISO Date Strings

Used in `ContributionData.contributions` keys and week boundaries.

- **Format:** `YYYY-MM-DD`
- **Timezone:** UTC
- **Example:** `2024-12-25`

### Week Keys

Used internally for weekly aggregation.

- **Format:** `YYYY-WNN`
- **Standard:** ISO 8601 week date
- **Example:** `2024-W52`

### Unix Timestamps

All timestamps are in **seconds** since Unix epoch.

- **Type:** `number`
- **Example:** `1735104000`

---

## Design Principles

### Unix Philosophy Applied

1. **Text-Based**: All formats are JSON (plain text)
2. **Composable**: Types are designed to be nested and reused
3. **Minimal**: No circular dependencies, no optional complexity
4. **Scriptable**: Easy to parse with `jq`, `grep`, `awk`

### Type Safety

All types are exported from `@commitflow/shared` package:

```typescript
import { GitCommit, ContributionData } from '@commitflow/shared';
```

---

## Validation

### Required Fields

All fields except those marked `?` are **required**.

### Timestamp Range

Valid range: `0` to `2147483647` (max 32-bit signed integer).

### Hash Formats

- **Full hash**: 40-character hexadecimal string
- **Short hash**: 8-character prefix (used in changelogs)

---

## See Also

- [CLI Documentation](./cli.md) - Command-line usage
- [React API Reference](./react.md) - Component props
- [Pipeline Integration Guide](./pipelines.md) - Streaming examples
