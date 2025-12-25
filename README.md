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

# Use in your React app
npm install @commitflow/react
```

That's it. You now have:
- ✅ Structured contribution data (`stats.json`)
- ✅ Customer-facing changelog (`changelog.json`)
- ✅ Interactive web preview
- ✅ React components for your app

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

### 3. React Components

Drop-in changelog components for your app:

```tsx
import { Changelog, ChangelogPage } from '@commitflow/react';
import '@commitflow/react/style.css';
import data from './changelog.json';

// Full-page changelog (auto-loads /changelog.json)
function App() {
  return <ChangelogPage />;
}

// Or use the component with custom data
function Updates() {
  return <Changelog data={data} theme="dark" />;
}
```

**Design Philosophy** (like shadcn/ui):
- **Copy & Customize**: Components are unstyled, fully customizable
- **Type-Safe**: Full TypeScript types exported
- **AI-Friendly**: Ask AI to modify components using types as reference
- **No Lock-In**: Own your component code

**Customize with AI**:
```tsx
// 1. Import types
import type { ChangelogData, ChangelogWeek } from '@commitflow/react';

// 2. Ask AI (Claude, GPT-4, etc.):
//    "Create a minimalist Changelog component using these types:
//     - ChangelogData with metadata.weeksCount and weeks array
//     - Each week has startDate, endDate, summary, stats, commits
//     - Use Tailwind CSS, dark mode support
//     - Style like [your brand reference]"
```

**All Components**:
- `CommitFlow` - Full analytics dashboard
- `Heatmap` - GitHub-style contribution graph
- `Timeline` - Vertical commit history
- `Changelog` - Product release notes
- `ChangelogPage` - Standalone changelog page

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
// Changelog with theme
<Changelog 
  data={changelogData}
  theme="dark"
/>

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
# CLI
npm install -g @commitflow/cli
# or
pnpm add -g @commitflow/cli

# React SDK
npm install @commitflow/react
# or
pnpm add @commitflow/react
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
