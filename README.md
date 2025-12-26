# Commitflow

Transform git logs into beautiful contribution analytics and AI-powered product changelogs.

**Perfect for**: Open source maintainers, product teams, developer communities.

---

## Quick Start (4 commands)

```bash
# 1. Install CLI
npm install -g @commitflow/cli

# 2. Generate contribution data from your repo
commitflow --since "90 days ago" > stats.json

# 3. Generate AI-powered changelog
export OPENAI_API_KEY=sk-xxx
commitflow changelog

# 4. Preview in browser
commitflow ui

# Copy React components to your project (like shadcn/ui)
commitflow use @react/changelog
```

That's it. You now have:
- ✅ Structured contribution data (`stats.json`)
- ✅ Customer-facing changelog (`changelog.json`)
- ✅ Interactive web preview
- ✅ React components copied to your project (fully customizable)

---

## What It Does

### 1. Contribution Analytics

Turn git logs into structured statistics:

```bash
commitflow --since "30 days ago" > stats.json
```

**Tracks**:
- Commits per day/author
- Lines added/deleted
- Files changed
- Author breakdown

### 2. AI Changelog Generation

Transform git commits into customer-facing product updates:

```bash
commitflow changelog
```

**Features**:
- Smart weekly aggregation
- Professional summaries (no technical jargon)
- Incremental generation (only processes new commits)
- Auto-merges with existing changelog

### 3. React Components (Copy Source Code)

Copy component source files directly to your project (like shadcn/ui):

```bash
# Copy Changelog component to ./src/components/ui
commitflow use @react/changelog

# Copy to custom directory
commitflow use @react/timeline --path ./components

# Copy all available components
commitflow use @react/changelog
commitflow use @react/timeline
commitflow use @react/heatmap
```

**Use in your React app**:
```tsx
import { WeekCard } from './components/ui/Changelog';
import type { WeekStats } from './components/ui/Changelog';

function Updates() {
  const weekData = {
    dateRange: "Dec 23 - 29, 2024",
    summary: "**Improved app performance**.\n\nOptimized database queries reducing load times by 50%.",
    stats: {
      commitsCount: 15,
      contributorsCount: 3,
      filesChangedCount: 8,
      additions: 456,
      deletions: 123
    } as WeekStats,
    generatedDate: "Dec 29, 2024"
  };

  return <WeekCard {...weekData} />;
}
```

**Design Philosophy** (like shadcn/ui):
- **Copy & Customize**: Components are copied to your project, fully customizable
- **Type-Safe**: Full TypeScript support
- **AI-Friendly**: Ask AI to modify components using the source code
- **No Lock-In**: You own the component code

**Conflict Resolution**:
```bash
# Ask before overwriting (default)
commitflow use @react/changelog
# → File exists: ./src/components/ui/Changelog.tsx. Overwrite? (yes/no):

# Force overwrite all files
commitflow use @react/changelog --overwrite force

# Skip existing files
commitflow use @react/changelog --overwrite skip
```

**Available Components**:
- `Changelog` - Product release notes with modular subcomponents (`WeekCard`, `WeekCardHeader`, `WeekCardSummary`, `WeekCardStats`, `WeekCardFooter`)
- `Timeline` - Vertical commit history
- `Heatmap` - GitHub-style contribution graph

**Note**: After copying components, you may need to install dependencies:
```bash
npm install react-markdown lucide-react
```

---

## Common Use Cases

**Track your project**:
```bash
commitflow --since "90 days ago" > stats.json
commitflow ui
```

**Generate release notes**:
```bash
commitflow changelog --output changelog.json
```

**Filter by author**:
```bash
commitflow --author "John" > john-stats.json
```

**Custom date range**:
```bash
commitflow --since "2024-01-01" --until "2024-12-31" > stats.json
```

---

## Configuration

### Changelog Generation

```bash
# Default model: gpt-4o-mini
commitflow changelog --model gpt-4o

# Custom API endpoint
commitflow changelog --endpoint https://api.example.com/v1/chat/completions

# API key (or use OPENAI_API_KEY env var)
commitflow changelog --api-key sk-xxx

# Regenerate from specific commit
commitflow changelog --reset abc123
```

### React Component Props

```tsx
// WeekCard (Changelog component)
<WeekCard 
  dateRange="Dec 23 - 29, 2024"
  summary="**New feature release**\n\nAdded dark mode support."
  stats={{
    commitsCount: 15,
    contributorsCount: 3,
    filesChangedCount: 8,
    additions: 456,
    deletions: 123
  }}
  generatedDate="Dec 29, 2024"
/>

// Use individual subcomponents for custom layouts
<WeekCardHeader dateRange="Dec 23-29" commitsCount={15} />
<WeekCardStats stats={{...}} />

// Heatmap with interactivity
<Heatmap 
  data={statsData}
  onDayClick={(date, contributions) => console.log(date)}
  showLegend={true}
  theme="dark"
/>

// Standalone changelog page
<ChangelogPage />
```

---

## Installation

```bash
# CLI (only)
npm install -g @commitflow/cli
# or
pnpm add -g @commitflow/cli

# React components are copied to your project (not installed)
commitflow use @react/changelog
```

**Requirements**:
- Node.js 18+
- Git repository

---

## Advanced Usage

- **Pipeline integration** - [See Pipeline Guide](./docs/pipelines.md)
- **Complete CLI reference** - [See CLI Documentation](./docs/cli.md)
- **React API reference** - [See React Documentation](./docs/react.md)
- **Output format specs** - [See Data Structures](./docs/data-formats.md)

---

## Contributing

We welcome contributions! See [CONTRIBUTING.md](./CONTRIBUTING.md) for:
- Code quality standards
- Development setup
- Testing guidelines
- Architecture principles

---

## License

MIT

---

## Links

- [GitHub](https://github.com/yourusername/commitflow)
- [npm](https://www.npmjs.com/package/@commitflow/cli)
- [Documentation](./docs/)
