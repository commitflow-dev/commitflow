# Commitflow

Git contribution analyzer with AI-powered changelog generation.

## Features

- **Contribution Analytics**: Transform git log into structured statistics with file changes
- **AI Changelog Generation**: Generate customer-facing product updates automatically
- **Web Preview**: Interactive UI for visualizing contribution data
- **Unix Philosophy**: Pipe-friendly, scriptable, silent output

## Installation

```bash
pnpm install
pnpm build
pnpm link --global
```

## CLI Commands

### 1. Generate Statistics

Generate contribution data from git history.

```bash
# Basic usage - last 30 days with file statistics
commitflow --since "30 days ago" > stats.json

# Specific repository
commitflow --cwd /path/to/repo --since "90 days ago" > stats.json

# Filter by author
commitflow --author "Linus" > linus-stats.json

# Custom date range
commitflow --since "2024-01-01" --until "2024-12-31"

# Output formats
commitflow --format json > stats.json       # Aggregated JSON (default)
commitflow --format jsonl | jq '.author'    # JSON Lines (one per line)
```

### 2. Web Preview UI

Launch interactive web UI to visualize contribution data.

```bash
# Generate stats first
commitflow --since "90 days ago" > stats.json

# Launch UI (auto-opens browser)
commitflow ui
```

The UI includes:
- Contribution heatmap
- Timeline view
- File change statistics
- Author breakdown

### 3. AI Changelog Generation

Generate customer-facing product updates using AI.

```bash
# Generate changelog from stats.json
commitflow changelog

# Full workflow
commitflow --since "90 days ago" > stats.json
commitflow changelog

# Incremental updates (only processes new commits)
commitflow changelog

# Custom API configuration
commitflow changelog \
  --endpoint https://api.openai.com/v1/chat/completions \
  --api-key sk-xxx \
  --model gpt-4o

# Adjust concurrency for faster processing
commitflow changelog --concurrency 10

# Reset state and regenerate
commitflow changelog --reset abc123
commitflow changelog --reset abc123 --force  # Skip confirmation
```

**Changelog Features:**
- State tracking via `.commitflow` file
- Incremental generation (only processes new commits)
- Weekly aggregation with AI summaries
- Merges with existing changelog.json
- Customizable AI prompts

## Pipeline Examples

```bash
# Most productive day
commitflow | \
  jq -r '.contributions | to_entries[] | "\(.key) \(.value | length)"' | \
  sort -k2 -rn | head -1

# Top 5 contributors by commit count
commitflow | \
  jq '.authors' | \
  head -5

# Real-time monitoring (every minute)
watch -n 60 'commitflow --since "1 hour ago" | jq .metadata'

# Filter commits by file changes
commitflow --format jsonl | jq 'select(.additions > 100)'
```

## React SDK

```tsx
import { CommitFlow, Changelog, Heatmap } from '@commitflow/react';
import '@commitflow/react/style.css';
import data from './stats.json';

// Full contribution visualization
function App() {
  return <CommitFlow data={data} theme="dark" />;
}

// Individual components
function Stats() {
  return <Heatmap data={data} />;
}

function Updates() {
  const changelogData = { /* ... */ };
  return <Changelog data={changelogData} />;
}
```

## Architecture

```
commitflow/
├── packages/
│   ├── cli/           # commitflow CLI tool
│   ├── react/         # React 19 SDK + UI
│   └── shared/        # TypeScript types
```

## Output Formats

### stats.json Structure

```json
{
  "repo": "/path/to/repo",
  "dateRange": {"start": 1735000000, "end": 1735100000},
  "contributions": {
    "2025-12-25": {
      "Linus": {
        "count": 5,
        "additions": 120,
        "deletions": 45,
        "files": ["src/core.c", "README.md"],
        "commits": [...]
      }
    }
  },
  "authors": ["Linus"],
  "metadata": {
    "totalCommits": 5,
    "totalAuthors": 1,
    "totalAdditions": 120,
    "totalDeletions": 45,
    "totalFiles": 2
  }
}
```

### changelog.json Structure

```json
{
  "metadata": {
    "generatedAt": 1735100000,
    "weeksCount": 4,
    "totalCommits": 42
  },
  "weeks": [
    {
      "startDate": "2025-12-23",
      "endDate": "2025-12-29",
      "summary": "Made the app faster and fixed several bugs",
      "stats": {
        "commitsCount": 12,
        "contributorsCount": 3
      },
      "commits": ["abc123", "def456"]
    }
  ]
}
```

## Environment Variables

```bash
# OpenAI API key for changelog generation
export OPENAI_API_KEY=sk-xxx

# Or pass via --api-key flag
commitflow changelog --api-key sk-xxx
```
