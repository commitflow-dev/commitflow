# Commitflow

Git contribution flow visualizer - Unix Philosophy compliant.

## Philosophy

- **Do One Thing Well**: Single tool that transforms git log → visualization data
- **Text Streams**: stdin/stdout for everything
- **Composable**: Pipe-friendly with standard Unix tools
- **Silent**: No noise to stdout, only data

## Installation

```bash
pnpm install
pnpm build
pnpm link --global
```

## CLI Usage

### Generate contribution statistics

```bash
# Basic usage - last 30 days
commitflow --since "30 days ago" > stats.json

# Specific repository
commitflow --cwd /path/to/repo --since "90 days ago" > stats.json

# Filter by author
commitflow --author "Linus" > linus-stats.json

# Custom date range
commitflow --since "2024-01-01" --until "2024-12-31"
```

### Output formats

```bash
# Default: aggregated JSON (one object)
commitflow > stats.json

# JSON Lines: one commit per line
commitflow --format jsonl | jq '.author'

# Pipe to other tools
commitflow | jq '.metadata.totalCommits'
commitflow | jq '.authors | length'
commitflow --format jsonl | grep "Linus" | wc -l
```

### Pipeline examples

```bash
# Most productive day
commitflow | \
  jq -r '.contributions | to_entries[] | "\(.key) \(.value | length)"' | \
  sort -k2 -rn | head -1

# Top 5 contributors
commitflow | \
  jq '.authors' | \
  head -5

# Real-time monitoring (every minute)
watch -n 60 'commitflow --since "1 hour ago" | jq .metadata'
```

## React SDK Usage

```tsx
import { CommitFlow } from '@commitflow/react';
import '@commitflow/react/style.css';
import data from './stats.json';

function App() {
  return <CommitFlow data={data} theme="dark" />;
}
```

## Architecture

```
commitflow/                      # Single CLI tool
├── packages/
│   ├── cli/                    # commitflow command
│   ├── react/                  # React 19 SDK
│   └── shared/                 # TypeScript types
```

## Output Format

### Default JSON output

```json
{
  "repo": "/path/to/repo",
  "dateRange": {"start": 1735000000, "end": 1735100000},
  "contributions": {
    "2025-12-25": {
      "Linus": {"count": 5, "commits": [...]}
    }
  },
  "authors": ["Linus"],
  "metadata": {"totalCommits": 5, "totalAuthors": 1}
}
```

### JSON Lines output (--format jsonl)

```json
{"hash":"abc123","author":"Linus","email":"...","timestamp":1735100000,"message":"Fix bug"}
{"hash":"def456","author":"Torvalds","email":"...","timestamp":1735100100,"message":"Add feature"}
```

## Why Single Tool?

**Before** (bad):
```bash
commitflow-parse | commitflow-aggregate  # Two commands to remember!
```

**After** (good):
```bash
commitflow  # One tool, one job: git log → visualization data
```

This follows the Unix Philosophy: "Do one thing well" - not "do one small thing and require another tool to be useful".
