# @commitflow/react

Fully customizable Git contribution visualization components, shadcn/ui style.

## Philosophy

**Copy-paste components, not dependencies.**

These components are designed to be copied into your project, giving you:
- Full ownership of the code
- Complete customization freedom
- No breaking changes from library updates
- Tailwind CSS-driven styling

## Installation

```bash
# Install peer dependencies
pnpm add clsx tailwind-merge @commitflow/shared

# Copy the components you need
cp -r node_modules/@commitflow/react/dist/src/components ./src/commitflow
```

## Components

### Heatmap

GitHub-style contribution graph.

```tsx
import { Heatmap } from '@/commitflow';

<Heatmap
  data={contributionData}
  theme="light"
  onDayClick={(date, contributions) => console.log(date, contributions)}
  showLegend={true}
  className="w-full"
/>
```

**Props:**
- `data: ContributionData` - Git contribution data
- `theme?: "light" | "dark"` - Color theme (default: "light")
- `onDayClick?: (date, contributions) => void` - Click handler
- `showLegend?: boolean` - Show legend (default: true)
- `className?: string` - Additional Tailwind classes

### Timeline

Detailed commit list for a selected date.

```tsx
import { Timeline } from '@/commitflow';

<Timeline
  data={contributionData}
  selectedDate="2025-01-01"
  onClose={() => setSelectedDate(undefined)}
  theme="light"
  className="max-w-2xl"
/>
```

**Props:**
- `data: ContributionData` - Git contribution data
- `selectedDate?: string` - Date to show (YYYY-MM-DD)
- `onClose?: () => void` - Close handler
- `theme?: "light" | "dark"` - Color theme (default: "light")
- `className?: string` - Additional Tailwind classes

### CommitFlow

Main component combining Heatmap + Timeline.

```tsx
import { CommitFlow } from '@/commitflow';

<CommitFlow data={contributionData} theme="light" />
```

## Data Format

```typescript
interface ContributionData {
  repo: string;
  dateRange: { start: number; end: number };
  contributions: Record<string, Record<string, {
    count: number;
    commits: Array<{
      hash: string;
      author: string;
      email: string;
      timestamp: number;
      message: string;
    }>;
  }>>;
  authors: string[];
  metadata: {
    totalCommits: number;
    totalAuthors: number;
    totalAdditions: number;
    totalDeletions: number;
    totalFiles: number;
  };
}
```

## Generating Data

Use the CLI tool:

```bash
# Generate contribution data
commitflow --since "90 days ago" > stats.json

# Read in your app
import data from './stats.json';
<CommitFlow data={data} />
```

## Customization

### Styling

All components use Tailwind CSS. Override any style:

```tsx
<Heatmap className="gap-2" /> // Change spacing
```

### Theming

Create custom themes using Tailwind colors:

```tsx
// Edit the component directly
const colors = theme === "custom"
  ? ["bg-purple-50", "bg-purple-200", "bg-purple-400", "bg-purple-600", "bg-purple-800"]
```

### Composition

Mix components any way you want:

```tsx
function MyDashboard() {
  return (
    <>
      <Heatmap data={data} theme="dark" showLegend={false} />
      {selectedDate && (
        <Timeline
          data={data}
          selectedDate={selectedDate}
          onClose={() => setSelectedDate(null)}
          className="my-8"
        />
      )}
    </>
  );
}
```

## Utils

```tsx
import { cn } from '@/commitflow/utils';

// Merge Tailwind classes intelligently
cn("px-4 py-2", isActive && "bg-blue-500", className)
```

## License

MIT
