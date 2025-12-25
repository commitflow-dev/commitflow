# Pipeline Integration Guide

## Unix Philosophy in Action

commitflow is designed as a **Unix filter**: reads data, transforms it, outputs to stdout. This enables seamless composition with other tools via pipes.

## Core Principles

1. **Text Streams**: Input/output as plain text (JSON)
2. **Silent Operation**: Only data to stdout, logs to stderr
3. **Composability**: Works with `jq`, `grep`, `awk`, `sed`, `sort`
4. **Scriptability**: All options via CLI flags, no prompts

---

## Basic Pipeline Patterns

### Redirect Output

```bash
# Save to file
commitflow --since "90 days ago" > stats.json

# Append to existing file
commitflow --since "7 days ago" >> weekly-stats.json
```

### Pipe to jq

```bash
# Extract specific fields
commitflow --format jsonl | jq '.author, .message'

# Filter by condition
commitflow --format jsonl | jq 'select(.additions > 500)'

# Aggregate statistics
commitflow --format jsonl | jq -s 'map(.additions) | add'

# Count commits per author
commitflow --format jsonl | jq -r '.author' | sort | uniq -c | sort -rn
```

### Pipe to grep

```bash
# Filter commits by keyword
commitflow --format jsonl | grep -i "fix"

# Extract commits with specific file changes
commitflow --format jsonl | grep "cli.ts"
```

### Pipe to awk

```bash
# Calculate average lines changed per commit
commitflow --format jsonl | jq -c '{add: .additions, del: .deletions}' \
  | awk -F',' '{add+=$1; del+=$2} END {print "Avg add:", add/NR, "Avg del:", del/NR}'

# Extract and count file extensions
commitflow --format jsonl | jq -r '.files[]' \
  | awk -F. '{print $NF}' | sort | uniq -c | sort -rn
```

---

## Real-World Examples

### Top Contributors

```bash
# Commits per author (sorted)
commitflow --format jsonl \
  | jq -r '.author' \
  | sort \
  | uniq -c \
  | sort -rn
```

**Output:**

```
     42 Alice Johnson
     38 Bob Smith
     15 Charlie Brown
```

### Most Active Files

```bash
# Files changed most frequently
commitflow --format jsonl \
  | jq -r '.files[]' \
  | sort \
  | uniq -c \
  | sort -rn \
  | head -20
```

**Output:**

```
      8 src/index.ts
      6 src/parser.ts
      5 README.md
      4 src/ui/theme.tsx
```

### Code Churn Analysis

```bash
# High churn files (most additions + deletions)
commitflow --format jsonl \
  | jq -c '{hash, files: .files}' \
  | jq -r '.files[]' \
  | sort \
  | uniq -c \
  | awk '$1 > 5 {print $0}'
```

### Daily Commit Velocity

```bash
# Commits per day
commitflow --format jsonl \
  | jq -r '.timestamp | todate | split("T")[0]' \
  | sort \
  | uniq -c
```

**Output:**

```
      5 2024-12-23
      8 2024-12-24
      3 2024-12-25
```

### Large Refactors

```bash
# Find big commits (>1000 lines)
commitflow --format jsonl \
  | jq 'select(.additions + .deletions > 1000)'
```

### Bug Fix Analysis

```bash
# Search "fix" commits with file details
commitflow --format jsonl \
  | jq 'select(.message | test("fix"; "i"))' \
  | jq -r '.files[]' \
  | sort \
  | uniq -c \
  | sort -rn
```

### Author-Specific Stats

```bash
# Total contributions per author
for author in $(commitflow --format jsonl | jq -r '.author' | sort -u); do
  echo "=== $author ==="
  commitflow --author "$author" --format jsonl \
    | jq -s 'map(.additions + .deletions) | add'
done
```

---

## Advanced Compositions

### Generate Custom Reports

```bash
#!/bin/bash
# Generate weekly contribution report

echo "# Weekly Contribution Report"
echo "Generated: $(date)"
echo ""

echo "## Top Contributors"
commitflow --since "7 days ago" --format jsonl \
  | jq -r '.author' \
  | sort | uniq -c | sort -rn | head -10

echo ""
echo "## Most Active Files"
commitflow --since "7 days ago" --format jsonl \
  | jq -r '.files[]' \
  | sort | uniq -c | sort -rn | head -10

echo ""
echo "## Summary Statistics"
commitflow --since "7 days ago" --format jsonl \
  | jq -s '{
    commits: length,
    additions: map(.additions) | add,
    deletions: map(.deletions) | add
  }'
```

### Continuous Monitoring

```bash
# Watch for new commits every 5 minutes
while true; do
  NEW_COMMITS=$(commitflow --since "5 minutes ago" --format jsonl | jq -s 'length')
  if [ "$NEW_COMMITS" -gt 0 ]; then
    echo "[$(date)] $NEW_COMMITS new commits detected"
  fi
  sleep 300
done
```

### Backup with Timestamp

```bash
# Daily backup with timestamp
commitflow --since "24 hours ago" > "stats-$(date +%Y%m%d).json"
```

### Cross-Repository Comparison

```bash
# Compare commits across multiple repos
for repo in /path/to/repos/*; do
  echo "=== $(basename $repo) ==="
  commitflow --cwd "$repo" --since "30 days ago" \
    | jq '{commits: .metadata.totalCommits, authors: .metadata.totalAuthors}'
done
```

---

## Integration with CI/CD

### GitHub Actions Example

```yaml
name: Weekly Stats
on:
  schedule:
    - cron: '0 9 * * 1'  # Every Monday 9am
  workflow_dispatch:

jobs:
  stats:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
        with:
          fetch-depth: 0

      - name: Install commitflow
        run: npm install -g @commitflow/cli

      - name: Generate stats
        run: |
          commitflow --since "7 days ago" > stats.json

      - name: Upload artifacts
        uses: actions/upload-artifact@v3
        with:
          name: weekly-stats
          path: stats.json
```

### GitLab CI Example

```yaml
weekly_stats:
  image: node:20
  script:
    - npm install -g @commitflow/cli
    - commitflow --since "7 days ago" > stats.json
  artifacts:
    paths:
      - stats.json
  only:
    - schedules
```

---

## Performance Considerations

### Streaming for Large Repos

For repositories with 10k+ commits, use `--format jsonl` for streaming:

```bash
# Stream line by line (low memory)
commitflow --format jsonl | jq '.additions' | awk '{sum+=$1} END {print sum}'
```

### Incremental Processing

Use date ranges to limit data:

```bash
# Last N days instead of full history
commitflow --since "30 days ago" > stats.json
```

### Parallel Processing

```bash
# Process different date ranges in parallel
commitflow --since "2024-01-01" --until "2024-06-30" > h1.json &
commitflow --since "2024-07-01" --until "2024-12-31" > h2.json &
wait
```

---

## Error Handling in Pipelines

### Continue on Errors

```bash
# Process even if some commits fail
commitflow --format jsonl 2>/dev/null | jq '.author' | sort | uniq -c
```

### Log Errors Separately

```bash
# Separate data and logs
commitflow --format jsonl 2>errors.log | jq '.message'
```

### Check Exit Codes

```bash
#!/bin/bash
commitflow --since "7 days ago" > stats.json
if [ $? -eq 0 ]; then
  echo "Success: $(jq '.metadata.totalCommits' stats.json) commits"
else
  echo "Error: commitflow failed"
  exit 1
fi
```

---

## Changelog Generation in Pipelines

### Automated Weekly Release Notes

```bash
#!/bin/bash
# Generate weekly release notes automatically

set -e

# Generate stats
commitflow --since "7 days ago" > stats.json

# Generate changelog
commitflow changelog --concurrency 10

# Extract latest week
jq '.weeks[-1]' changelog.json > latest-week.json

# Create release notes
cat > RELEASE_NOTES.md << EOF
# Release Notes - Week of $(date +%Y-%m-%d)

$(jq -r '.weeks[-1].summary' changelog.json)

## Statistics
- Commits: $(jq -r '.weeks[-1].stats.commitsCount' changelog.json)
- Contributors: $(jq -r '.weeks[-1].stats.contributorsCount' changelog.json)
- Files Changed: $(jq -r '.weeks[-1].stats.filesChangedCount' changelog.json)
EOF
```

### Incremental Updates with Cron

```bash
# crontab entry: Run every Monday at 9am
0 9 * * 1 cd /path/to/repo && commitflow --since "7 days ago" > stats.json && commitflow changelog && git add changelog.json && git commit -m "Update changelog"
```

---

## Best Practices

### 1. Always Use stderr for Logs

```bash
# GOOD - errors go to stderr
commitflow 2>errors.log | jq '.'

# BAD - mixed output
commitflow | jq '.' 2>&1
```

### 2. Quote Date Arguments

```bash
# GOOD - quoted
commitflow --since "90 days ago"

# BAD - unquoted (shell interpretation)
commitflow --since 90 days ago
```

### 3. Use Specific Formats

```bash
# GOOD - explicit format
commitflow --format jsonl | jq '.'

# BAD - assuming default format
commitflow | jq '.author'  # fails with aggregated JSON
```

### 4. Combine with Other Unix Tools

```bash
# GOOD - leverage Unix philosophy
commitflow --format jsonl | jq -r '.files[]' | sort | uniq -c | sort -rn

# BAD - do everything in one tool
commitflow --format jsonl | jq '...'  # complex jq is hard to read
```

### 5. Handle Large Outputs

```bash
# GOOD - stream line by line
commitflow --format jsonl | while read -r commit; do
  echo "$commit" | jq '.message'
done

# BAD - load entire file into memory
COMMITS=$(commitflow --format jsonl)  # dangerous for large repos
```

---

## See Also

- [CLI Documentation](./cli.md) - Command reference
- [Data Format Specifications](./data-formats.md) - JSON schemas
- [React API Reference](./react.md) - UI components
