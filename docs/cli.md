# CLI Documentation

## Overview

`commitflow` is a command-line tool that transforms git repository data into structured visualization formats. It follows Unix philosophy: read from git, write to stdout, silent execution.

## Installation

```bash
npm install -g @commitflow/cli
# or
npx commitflow [command]
```

## Commands

### Main Command (Generate Stats)

Transforms git log into aggregated contribution data.

```bash
commitflow [options]
```

**Options:**

| Flag | Type | Default | Description |
|------|------|---------|-------------|
| `--cwd <path>` | string | `process.cwd()` | Repository path |
| `--since <date>` | string | - | Git date format (e.g., `"90 days ago"`, `"2024-01-01"`) |
| `--until <date>` | string | - | Git date format |
| `--author <name>` | string | - | Filter commits by author |
| `--format <fmt>` | `json` \| `jsonl` | `json` | Output format |

**Output:**

- **JSON** (default): Aggregated contribution data with daily/weekly statistics
- **JSONL**: One commit per line, for streaming processing

### UI Command

Launches local web server with interactive visualization.

```bash
commitflow ui
```

**Requirements:** `stats.json` must exist in current directory.

**Behavior:**
- Scans port 3000-3100 for available port
- Auto-opens browser to `http://localhost:PORT`
- Serves with auto-injected data

### Changelog Command

Generates AI-powered product changelogs from commits.

```bash
commitflow changelog [options]
```

**Options:**

| Flag | Type | Default | Description |
|------|------|---------|-------------|
| `--input <path>` | string | `./stats.json` | Input stats file |
| `--output <path>` | string | `./changelog.json` | Output changelog file |
| `--endpoint <url>` | string | OpenAI API | Custom API endpoint |
| `--api-key <key>` | string | `$OPENAI_API_KEY` | API key |
| `--model <name>` | string | `gpt-4o-mini` | LLM model |
| `--prompt <text>` | string | - | Custom AI prompt |
| `--concurrency <num>` | number | `5` | Concurrent API requests |
| `--reset <hash>` | string | - | Reset state from commit hash |
| `--force` | boolean | `false` | Skip reset confirmation |
| `--cwd <path>` | string | `process.cwd()` | Working directory |

## Output Formats

### JSON Format (Default)

Aggregated contribution data:

```json
{
  "repo": "/path/to/repo",
  "dateRange": {
    "start": 1704067200,
    "end": 1735689600
  },
  "contributions": {
    "2024-12-25": {
      "John Doe": {
        "count": 5,
        "commits": [...],
        "additions": 234,
        "deletions": 56,
        "files": ["src/foo.ts", "README.md"]
      }
    }
  },
  "authors": ["Alice", "Bob"],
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

### JSONL Format

One JSON object per commit:

```jsonl
{"hash":"abc123","author":"Alice","email":"alice@example.com","timestamp":1735104000,"message":"Fix bug","additions":10,"deletions":5,"files":["src.ts"]}
{"hash":"def456","author":"Bob","email":"bob@example.com","timestamp":1735104060,"message":"Add feature","additions":100,"deletions":0,"files":["feature.ts"]}
```

## Usage Examples

### Basic Usage

```bash
# Last 90 days
commitflow --since "90 days ago" > stats.json

# Specific date range
commitflow --since "2024-01-01" --until "2024-12-31" > q1-2024.json

# Filter by author
commitflow --author "Alice" > alice-stats.json

# Different repository
commitflow --cwd /path/to/repo --since "30 days ago" > stats.json
```

### Pipeline Integration

```bash
# Count total additions
commitflow --format jsonl | jq -s 'map(.additions) | add'

# Most active files
commitflow --format jsonl | jq -r '.files[]' | sort | uniq -c | sort -rn

# Commits per day
commitflow --format jsonl | jq -r '.timestamp | todate' | cut -d'T' -f1 | sort | uniq -c

# Large commits (>500 lines)
commitflow --format jsonl | jq 'select(.additions > 500)'

# Commits by specific file pattern
commitflow --format jsonl | jq 'select(.files[] | test("cli"))'
```

### Changelog Generation

```bash
# Using default OpenAI API
commitflow changelog

# Custom API endpoint
commitflow changelog --endpoint https://api.example.com/v1/chat/completions --api-key sk-xxx

# High concurrency for faster processing
commitflow changelog --concurrency 10

# Reset and regenerate from specific commit
commitflow changelog --reset abc123

# Reset without confirmation (automation)
commitflow changelog --reset abc123 --force
```

### UI Preview

```bash
# Generate stats first
commitflow --since "90 days ago" > stats.json

# Launch preview
commitflow ui
```

## Exit Codes

- `0`: Success
- `1`: Error (git not found, invalid repo, API error, etc.)

## Error Messages

All errors go to **stderr**, not stdout. This allows piping data even when errors occur.

```
commitflow: fatal: not a git repository
commitflow: API request failed: 401 Unauthorized
```

## Performance

- **O(1)** git command spawns (single `git log` with numstat)
- **Streaming** output for JSONL format
- **Concurrent** API requests for changelog generation (default: 5)

## Environment Variables

| Variable | Description |
|----------|-------------|
| `OPENAI_API_KEY` | Default API key for changelog generation |
| `NODE_ENV` | Affects logging behavior |

## See Also

- [Pipeline Integration Guide](./pipelines.md)
- [React API Reference](./react.md)
- [Data Format Specifications](./data-formats.md)
