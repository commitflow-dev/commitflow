# Examples

## Generate statistics for your project

```bash
# Basic usage
commitflow-parse --since "90 days ago" | commitflow-aggregate > stats.json

# Filter by author
commitflow-parse --author "John Doe" | commitflow-aggregate > john-commits.json

# Custom date range
commitflow-parse --since "2024-01-01" --until "2024-12-31" | commitflow-aggregate
```

## React integration

```tsx
// App.tsx
import { CommitFlow } from '@commitflow/react';
import '@commitflow/react/style.css';

function App() {
  const [data, setData] = useState(null);

  useEffect(() => {
    fetch('/stats.json')
      .then(r => r.json())
      .then(setData);
  }, []);

  if (!data) return <div>Loading...</div>;

  return (
    <div>
      <h1>Project Contributions</h1>
      <CommitFlow data={data} theme="dark" />
    </div>
  );
}
```

## CI/CD integration

```bash
# In your build script
commitflow-parse | commitflow-aggregate > public/stats.json
```

## Custom pipelines

```bash
# Top 5 contributors by commit count
commitflow-parse | \
  commitflow-aggregate | \
  jq '.authors' | \
  head -5

# Commits per day of week
commitflow-parse | \
  jq -r '.timestamp | date +%A' | \
  sort | uniq -c | sort -rn
```
