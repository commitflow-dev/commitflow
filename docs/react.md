# React API Reference

## Overview

`@commitflow/react` provides React components for visualizing git contribution data. All components follow a pure functional approach with Tailwind CSS for styling.

## Installation

```bash
npm install @commitflow/react @commitflow/shared
```

## Components

### CommitFlow

Main analytics dashboard combining heatmap and timeline.

```typescript
import { CommitFlow } from '@commitflow/react';
import type { ContributionData } from '@commitflow/shared';

function App() {
  const data: ContributionData = { /* ... */ };

  return <CommitFlow data={data} theme="light" />;
}
```

**Props:**

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `data` | `ContributionData` | **required** | Contribution data from CLI |
| `theme` | `"light" \| "dark"` | `"light"` | Visual theme |

**Usage:**

```tsx
import { CommitFlow } from '@commitflow/react';
import { useState, useEffect } from 'react';

function Dashboard() {
  const [data, setData] = useState<ContributionData | null>(null);

  useEffect(() => {
    fetch('/stats.json')
      .then(res => res.json())
      .then(setData);
  }, []);

  if (!data) return <div>Loading...</div>;

  return <CommitFlow data={data} theme="dark" />;
}
```

---

### Heatmap

GitHub-style contribution graph showing commit activity over time.

```typescript
import { Heatmap } from '@commitflow/react';
```

**Props:**

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `data` | `ContributionData` | **required** | Contribution data |
| `onDayClick` | `(date: string, contributions: Record<string, any>) => void` | `undefined` | Click handler callback |
| `theme` | `"light" \| "dark"` | `"light"` | Visual theme |
| `showLegend` | `boolean` | `true` | Show "Less/More" legend |
| `className` | `string` | `undefined` | Additional CSS classes |

**Contribution Levels:**

- **Level 0**: No commits (gray)
- **Level 1**: 1-9 commits (light green)
- **Level 2**: 10-99 commits (medium green)
- **Level 3**: 100-999 commits (dark green)
- **Level 4**: 1000+ commits (darkest green)

**Usage:**

```tsx
import { Heatmap } from '@commitflow/react';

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
        className="max-w-4xl mx-auto"
      />
      {selectedDate && <div>Selected: {selectedDate}</div>}
    </div>
  );
}
```

**Interactive Example:**

```tsx
function HeatmapWithDetails() {
  const [details, setDetails] = useState<any>(null);

  return (
    <div className="space-y-4">
      <Heatmap
        data={data}
        onDayClick={(date, contributions) => {
          const totalCommits = Object.values(contributions)
            .reduce((sum: number, item: any) => sum + item.count, 0);
          setDetails({ date, totalCommits, contributions });
        }}
        theme="light"
      />

      {details && (
        <div className="p-4 bg-blue-50 rounded-lg">
          <h3 className="font-semibold">{details.date}</h3>
          <p>{details.totalCommits} commits</p>
          {Object.entries(details.contributions).map(([author, data]: [string, any]) => (
            <div key={author}>{author}: {data.count} commits</div>
          ))}
        </div>
      )}
    </div>
  );
}
```

---

### Timeline

Chronological commit history displayed in vertical format (Changelog style).

```typescript
import { Timeline } from '@commitflow/react';
```

**Props:**

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `data` | `ContributionData` | **required** | Contribution data |
| `theme` | `"light" \| "dark"` | `"light"` | Visual theme |
| `className` | `string` | `undefined` | Additional CSS classes |

**Usage:**

```tsx
import { Timeline } from '@commitflow/react';

function CommitHistory() {
  return (
    <div className="max-w-3xl mx-auto">
      <Timeline
        data={data}
        theme="dark"
        className="py-8"
      />
    </div>
  );
}
```

**Features:**

- Reverse chronological order (newest first)
- Grouped by date
- Shows commit hash, message, and author
- Visual timeline with dots and connecting lines

---

### Changelog

Product release notes component with AI-generated summaries.

```typescript
import { Changelog, ChangelogPage, ChangelogData, ChangelogWeek } from '@commitflow/react';
```

**Types:**

```typescript
interface ChangelogWeek {
  startDate: string;        // ISO date (YYYY-MM-DD)
  endDate: string;
  summary: string;          // Markdown-formatted summary
  stats: {
    commitsCount: number;
    contributorsCount: number;
    filesChangedCount: number;
    additions: number;
    deletions: number;
  };
  commits: string[];        // Short commit hashes
}

interface ChangelogData {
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

**Changelog Component Props:**

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `data` | `ChangelogData` | **required** | Changelog data from CLI |
| `theme` | `"light" \| "dark"` | `"light"` | Visual theme |

**ChangelogPage Component:**

Standalone page with auto-loading and theme toggle. No props required.

**Usage:**

```tsx
import { Changelog } from '@commitflow/react';

function ReleaseNotes() {
  const [changelogData, setChangelogData] = useState<ChangelogData | null>(null);

  useEffect(() => {
    fetch('/changelog.json')
      .then(res => res.json())
      .then(setChangelogData);
  }, []);

  if (!changelogData) return <div>Loading...</div>;

  return <Changelog data={changelogData} theme="light" />;
}
```

**Standalone Page:**

```tsx
import { ChangelogPage } from '@commitflow/react';

function App() {
  return <ChangelogPage />;
}
```

The `ChangelogPage` component:
- Auto-loads data from `/changelog.json` or `window.__COMMITFLOW_CHANGELOG__`
- Auto-detects system theme preference
- Includes theme toggle button
- Shows loading state
- Handles missing data gracefully

---

## Styling

### Theme Support

All components support light and dark themes via Tailwind's dark mode:

```tsx
// Light theme
<CommitFlow data={data} theme="light" />

// Dark theme
<CommitFlow data={data} theme="dark" />
```

**Global Theme Configuration:**

```html
<!-- tailwind.config.js -->
module.exports = {
  darkMode: 'class', // or 'media'
  // ...
};
```

```tsx
// Toggle dark mode
document.documentElement.classList.add('dark');
```

### Custom Styling

Use the `className` prop to add custom styles:

```tsx
<Heatmap
  data={data}
  className="max-w-6xl mx-auto p-6 bg-white rounded-xl shadow-lg"
/>
```

### Tailwind Utilities

All components use `cn()` utility for class merging:

```typescript
import { cn } from '@commitflow/react/lib/utils';

// Merge classes with conditional logic
const className = cn(
  "base-classes",
  isActive && "active-classes",
  customClassName
);
```

---

## Data Loading

### Static JSON Files

```tsx
function Dashboard() {
  const [data, setData] = useState<ContributionData | null>(null);

  useEffect(() => {
    fetch('/stats.json')
      .then(res => res.json())
      .then(setData);
  }, []);

  if (!data) return <div>Loading...</div>;
  return <CommitFlow data={data} />;
}
```

### Auto-Injected Data (CLI UI Server)

When using `commitflow ui`, data is auto-injected:

```tsx
function Dashboard() {
  const [data, setData] = useState<ContributionData | null>(null);

  useEffect(() => {
    // Data injected by CLI
    if ((window as any).__COMMITFLOW_STATS__) {
      setData((window as any).__COMMITFLOW_STATS__);
    }
  }, []);

  if (!data) return <div>Loading...</div>;
  return <CommitFlow data={data} />;
}
```

### TypeScript Type Guards

```tsx
import type { ContributionData } from '@commitflow/shared';

function isContributionData(data: any): data is ContributionData {
  return (
    data &&
    typeof data.repo === 'string' &&
    typeof data.dateRange === 'object' &&
    typeof data.contributions === 'object'
  );
}

function safeLoader(json: any) {
  if (!isContributionData(json)) {
    throw new Error('Invalid ContributionData format');
  }
  return json;
}
```

---

## Composition Patterns

### Separate Views

```tsx
import { Heatmap, Timeline } from '@commitflow/react';

function SplitView() {
  return (
    <div className="grid grid-cols-2 gap-8">
      <div>
        <h2>Activity</h2>
        <Heatmap data={data} />
      </div>
      <div>
        <h2>History</h2>
        <Timeline data={data} />
      </div>
    </div>
  );
}
```

### Tabbed Interface

```tsx
function TabbedDashboard() {
  const [tab, setTab] = useState<'heatmap' | 'timeline' | 'changelog'>('heatmap');

  return (
    <div>
      <div className="flex gap-4 mb-4">
        <button onClick={() => setTab('heatmap')}>Heatmap</button>
        <button onClick={() => setTab('timeline')}>Timeline</button>
        <button onClick={() => setTab('changelog')}>Changelog</button>
      </div>

      {tab === 'heatmap' && <Heatmap data={data} />}
      {tab === 'timeline' && <Timeline data={data} />}
      {tab === 'changelog' && <Changelog data={changelogData} />}
    </div>
  );
}
```

### Custom Layout

```tsx
function CustomDashboard() {
  return (
    <div className="grid grid-cols-12 gap-6">
      <div className="col-span-12">
        <Heatmap data={data} showLegend={false} />
      </div>
      <div className="col-span-8">
        <Timeline data={data} />
      </div>
      <div className="col-span-4">
        <Changelog data={changelogData} />
      </div>
    </div>
  );
}
```

---

## Next.js Integration

### App Router

```tsx
// app/page.tsx
'use client';

import { CommitFlow } from '@commitflow/react';
import { ContributionData } from '@commitflow/shared';

async function getData(): Promise<ContributionData> {
  const res = await fetch('http://localhost:3000/stats.json', {
    cache: 'no-store',
  });
  return res.json();
}

export default async function Page() {
  const data = await getData();

  return <CommitFlow data={data} theme="light" />;
}
```

### Static Generation

```tsx
// app/page.tsx
import { CommitFlow } from '@commitflow/react';
import data from '../public/stats.json';

export default function Page() {
  return <CommitFlow data={data} />;
}
```

---

## Vite Integration

```tsx
// src/App.tsx
import { CommitFlow } from '@commitflow/react';
import data from '/stats.json';

function App() {
  return <CommitFlow data={data} theme="dark" />;
}
```

---

## Performance Tips

### Memoization

```tsx
import { useMemo } from 'react';
import { Heatmap } from '@commitflow/react';

function OptimizedHeatmap({ rawData }: { rawData: ContributionData }) {
  // Memoize expensive transformations
  const data = useMemo(() => rawData, [rawData]);

  return <Heatmap data={data} />;
}
```

### Code Splitting

```tsx
import { lazy, Suspense } from 'react';

const CommitFlow = lazy(() => import('@commitflow/react').then(m => ({ default: m.CommitFlow })));

function App() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <CommitFlow data={data} />
    </Suspense>
  );
}
```

---

## Accessibility

All components include:

- Semantic HTML structure
- ARIA labels where appropriate
- Keyboard navigation support
- Screen reader friendly
- High contrast in both themes

---

## Browser Support

- Chrome/Edge: Latest 2 versions
- Firefox: Latest 2 versions
- Safari: Latest 2 versions
- Mobile browsers (iOS Safari, Chrome Mobile)

---

## See Also

- [CLI Documentation](./cli.md) - Generate data for components
- [Data Format Specifications](./data-formats.md) - Type definitions
- [Pipeline Integration Guide](./pipelines.md) - Automate data generation
