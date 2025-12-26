# React Components - Copy Source Code

## Overview

Commitflow React components are designed to be **copied directly into your project** (similar to shadcn/ui). This gives you complete control over the code, allowing full customization without any npm package dependencies.

## Philosophy

**Copy & Customize** - Not "install and import"

- ✅ **You own the code**: Components are copied to your project
- ✅ **Full customization**: Modify anything, no restrictions
- ✅ **No lock-in**: Not tied to package versions or updates
- ✅ **AI-friendly**: Ask AI to modify components using the source code
- ✅ **Type-safe**: Full TypeScript support

## Installation

### Step 1: Copy Components

```bash
# Copy Changelog component
commitflow use @react/changelog

# Copy Timeline component
commitflow use @react/timeline

# Copy Heatmap component
commitflow use @react/heatmap

# Copy to custom directory
commitflow use @react/changelog --path ./components
```

### Step 2: Install Dependencies

After copying components, install required dependencies:

```bash
npm install react-markdown lucide-react clsx tailwind-merge
# or
pnpm add react-markdown lucide-react clsx tailwind-merge
```

### Step 3: Use in Your App

```tsx
import { Changelog } from './components/ui/Changelog';
import changelogData from './changelog.json';

function App() {
  return <Changelog data={changelogData} theme="dark" />;
}
```

## Available Components

### Changelog

Product release notes component featuring minimal design with abundant whitespace. Composed of modular subcomponents for maximum flexibility.

**Files copied:**
- `Changelog.tsx` (~200 lines)

**Core Components:**

The `Changelog.tsx` file exports these atomic components:

| Component | Purpose |
|-----------|---------|
| `WeekCard` | Main card component combining all subcomponents |
| `WeekCardHeader` | Date range and commit count display |
| `WeekCardSummary` | Markdown-formatted AI summary |
| `WeekCardStats` | Statistics pills (commits, contributors, files, additions, deletions) |
| `WeekCardFooter` | Generated date with CommitFlow verification link |

**Usage:**

```tsx
import { WeekCard } from './components/ui/Changelog';
import type { WeekStats } from './components/ui/Changelog';

function ReleaseNotes() {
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

**Props:**

All components use flat props for maximum composability.

`WeekCard` (composite component):

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `dateRange` | `string` | **required** | Formatted date range (e.g., "Dec 23 - 29, 2024") |
| `summary` | `string` | **required** | Markdown-formatted summary text |
| `stats` | `WeekStats` | **required** | Statistics object (see below) |
| `generatedDate` | `string` | **required** | Generation date (e.g., "Dec 29, 2024") |

`WeekStats` interface:

```typescript
interface WeekStats {
  commitsCount: number;        // Total commits in this week
  contributorsCount: number;   // Number of unique contributors
  filesChangedCount: number;   // Number of files changed
  additions: number;           // Lines added
  deletions: number;           // Lines deleted
}
```

**Individual Subcomponents:**

```tsx
// Use header alone
<WeekCardHeader dateRange="Dec 23-29, 2024" commitsCount={15} />

// Use stats alone
<WeekCardStats stats={{ commitsCount: 15, contributorsCount: 3, ... }} />

// Combine custom layout
<div>
  <WeekCardHeader {...headerProps} />
  <WeekCardSummary summary="Custom summary..." />
  <WeekCardFooter generatedDate="Dec 29, 2024" />
</div>
```

**Features:**
- Extreme minimalism with abundant whitespace
- Composable atomic components
- Markdown support via `react-markdown`
- Responsive stat pills with icons (lucide-react)
- Gradient hover indicator
- CSS variable-based theming (light/dark mode)
- Type-safe with inline TypeScript definitions

---

### Timeline

Chronological commit history in vertical format.

**Files copied:**
- `Timeline.tsx` (~100 lines)
- `types.ts` (shared types)

**Usage:**
```tsx
import { Timeline } from './components/ui/Timeline';
import type { ContributionData } from './types';

function CommitHistory() {
  return (
    <div className="max-w-3xl mx-auto">
      <Timeline data={data} theme="dark" />
    </div>
  );
}
```

**Props:**

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `data` | `ContributionData` | **required** | Contribution data |
| `theme` | `"light" \| "dark"` | `"light"` | Visual theme |
| `className` | `string` | `undefined` | Additional CSS classes |

**Features:**
- Reverse chronological order (newest first)
- Grouped by date
- Shows commit hash, message, and author
- Visual timeline with dots and connecting lines

---

### Heatmap

GitHub-style contribution graph.

**Files copied:**
- `Heatmap.tsx` (~120 lines)
- `types.ts` (shared types, if not already copied)
- `lib/utils.ts` (utility functions)

**Usage:**
```tsx
import { Heatmap } from './components/ui/Heatmap';
import type { ContributionData } from './types';

function ActivityGraph() {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const handleDayClick = (date: string, contributions: Record<string, any>) => {
    setSelectedDate(date);
    console.log(`Date: ${date}`, contributions);
  };

  return (
    <div>
      <Heatmap
        data={data}
        onDayClick={handleDayClick}
        theme="dark"
        showLegend={true}
      />
      {selectedDate && <div>Selected: {selectedDate}</div>}
    </div>
  );
}
```

**Props:**

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `data` | `ContributionData` | **required** | Contribution data |
| `onDayClick` | `(date: string, contributions: any) => void` | `undefined` | Click handler |
| `theme` | `"light" \| "dark"` | `"light"` | Visual theme |
| `showLegend` | `boolean` | `true` | Show "Less/More" legend |
| `className` | `string` | `undefined` | Additional CSS classes |

**Contribution Levels:**
- Level 0: No commits (gray)
- Level 1: 1-9 commits (light color)
- Level 2: 10-99 commits (medium color)
- Level 3: 100-999 commits (dark color)
- Level 4: 1000+ commits (darkest color)

## CLI Command Options

### Basic Usage

```bash
commitflow use @react/changelog
```

This copies the component to `./src/components/ui/` (default path).

### Custom Output Path

```bash
commitflow use @react/timeline --path ./components
```

### Conflict Resolution

When files already exist, you can choose how to handle conflicts:

```bash
# Ask before overwriting (default, interactive)
commitflow use @react/changelog
# → File exists: ./src/components/ui/Changelog.tsx. Overwrite? (yes/no):

# Force overwrite all files (no prompts)
commitflow use @react/changelog --overwrite force

# Skip existing files (no prompts)
commitflow use @react/changelog --overwrite skip
```

### Copy Multiple Components

```bash
# Copy all components
commitflow use @react/changelog
commitflow use @react/timeline
commitflow use @react/heatmap
```

Or use a loop:
```bash
for component in changelog timeline heatmap; do
  commitflow use @react/$component
done
```

## Customization

### Modify Component Styles

Since you own the code, you can modify anything:

```tsx
// In your copied Changelog.tsx
export function Changelog({ data, theme = "light" }: ChangelogProps) {
  // Change the design as you wish
  return (
    <div className="my-custom-styles">
      {/* Your custom implementation */}
    </div>
  );
}
```

### Use AI to Customize

Copy the component code, then ask AI (Claude, GPT-4, etc.):

```
"Modify this Changelog component to:
- Use card-based layout instead of timeline
- Add category tags for each week
- Change color scheme to match our brand (blue/indigo)
- Add search/filter functionality

Here's the current component code:
[paste your Changelog.tsx code]
```

### Update Component

When we release updates to components:

```bash
# Force overwrite with latest version
commitflow use @react/changelog --overwrite force

# Then manually re-apply your customizations
```

**Tip:** Keep your customizations in a separate branch or file to make updates easier.

## Data Loading

### Generate Data

```bash
# Generate contribution statistics
commitflow --since "90 days ago" > stats.json

# Generate changelog
export OPENAI_API_KEY=sk-xxx
commitflow changelog
```

### Load Data in React

```tsx
// From public directory
function App() {
  const [data, setData] = useState(null);

  useEffect(() => {
    fetch('/stats.json')
      .then(res => res.json())
      .then(setData);
  }, []);

  return data && <Heatmap data={data} />;
}

// From imported JSON (Vite)
import statsData from '/stats.json';
<Heatmap data={statsData} />

// From imported JSON (Next.js)
import statsData from '../public/stats.json';
<Heatmap data={statsData} />
```

## Framework Integration

### Next.js (App Router)

```tsx
// app/changelog/page.tsx
'use client';

import { Changelog } from '@/components/ui/Changelog';

export default function ChangelogPage() {
  const [data, setData] = useState(null);

  useEffect(() => {
    fetch('/changelog.json')
      .then(res => res.json())
      .then(setData);
  }, []);

  if (!data) return <div>Loading...</div>;

  return <Changelog data={data} />;
}
```

### Vite

```tsx
// src/App.tsx
import { Changelog } from './components/ui/Changelog';
import changelogData from '/changelog.json';

function App() {
  return <Changelog data={changelogData} />;
}
```

### Create React App

```tsx
// src/App.js
import { Changelog } from './components/ui/Changelog';
import changelogData from './changelog.json';

function App() {
  return <Changelog data={changelogData} />;
}
```

## Tailwind CSS Configuration

Components use Tailwind CSS with CSS variables for theming.

### Install Tailwind

```bash
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
```

### Configure tailwind.config.js

```js
/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ['class'],
  content: [
    './src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        // ... more colors
      },
    },
  },
  plugins: [],
}
```

### Add CSS Variables

```css
/* app/globals.css or src/index.css */
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    --background: 0 0% 100%;
    --foreground: 222.2 84% 4.9%;
    --primary: 221.2 83.2% 53.3%;
    /* ... more variables */
  }

  .dark {
    --background: 222.2 84% 4.9%;
    --foreground: 210 40% 98%;
    --primary: 217.2 91.2% 59.8%;
    /* ... more variables */
  }
}
```

## TypeScript Types

Components include inline TypeScript types. No separate package needed.

If you need types elsewhere:

```tsx
// Copy types from the component file
export interface ChangelogWeek {
  startDate: string;
  endDate: string;
  summary: string;
  stats: {
    commitsCount: number;
    contributorsCount: number;
    filesChangedCount: number;
    additions: number;
    deletions: number;
  };
  commits: string[];
}

export interface ChangelogData {
  metadata: {
    generatedAt: number;
    weeksCount: number;
    totalCommits: number;
    dateRange: { start: number; end: number };
  };
  weeks: ChangelogWeek[];
  prompt: string;
}
```

## Performance Tips

### Memoization

```tsx
import { useMemo } from 'react';

function OptimizedChangelog({ rawData }) {
  const data = useMemo(() => rawData, [rawData]);
  return <Changelog data={data} />;
}
```

### Code Splitting

```tsx
import { lazy, Suspense } from 'react';

const Changelog = lazy(() => import('./components/ui/Changelog'));

function App() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <Changelog data={data} />
    </Suspense>
  );
}
```

## Troubleshooting

### Missing Types Error

If you see TypeScript errors about missing types:

```bash
# Make sure you copied all required files
commitflow use @react/changelog
commitflow use @react/timeline  # includes types.ts
commitflow use @react/heatmap   # includes types.ts and lib/utils.ts
```

### Styles Not Working

If components look unstyled:

1. Ensure Tailwind CSS is properly configured
2. Check that CSS variables are defined in your global CSS
3. Verify content paths in `tailwind.config.js`

### Module Not Found

```
Module not found: Can't resolve 'react-markdown'
```

Install missing dependencies:
```bash
npm install react-markdown lucide-react clsx tailwind-merge
```

## See Also

- [CLI Documentation](./cli.md) - Generate data for components
- [Data Format Specifications](./data-formats.md) - Data structure reference
- [Pipeline Integration Guide](./pipelines.md) - Automate data generation
