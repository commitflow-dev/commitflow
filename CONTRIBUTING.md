# Contributing to Commitflow

Thank you for considering contributing to Commitflow!

## Code Quality Standards

### Architecture Principles

**Unix Philosophy**:
- **Do One Thing Well**: Each function/module has a single responsibility
- **Text Streams**: stdin → stdout for data flow, stderr for logs
- **Composability**: Design for pipeline integration
- **Silence is Golden**: Only data to stdout, logs to stderr
- **No Surprises**: Deterministic behavior, clear errors

**Code Style**:
- **Pure Functions**: No side effects where possible, easy to test
- **Single Responsibility**: Functions under 100 lines, do one thing
- **Composition Over Inheritance**: Use composition patterns for extensibility
- **Type Safety**: Full TypeScript, no `any` types
- **Error Handling**: Explicit errors, helpful messages

### Performance Guidelines

- **O(1) Process Spawns**: Single git command instead of loops
- **Incremental Processing**: Track state, avoid duplicate work
- **Lazy Evaluation**: Compute only what's needed
- **Memory Efficiency**: Stream processing for large datasets

### File Size Limits

- **Dynamic languages** (TS/JS): Max 200 lines per file
- **Static languages**: Max 250 lines per file
- **Folder structure**: Max 8 files per folder (use subdirectories)

### Code Smells to Avoid

1. **Rigidity** - Hard to change without cascading modifications
2. **Redundancy** - Duplicated logic across files
3. **Circular Dependencies** - Modules depending on each other
4. **Fragility** - Changes break unrelated features
5. **Obscurity** - Unclear intent or structure
6. **Data Clumps** - Related data that should be objects
7. **Needless Complexity** - Over-engineering for simple problems

## Development Setup

```bash
# Clone and install
git clone https://github.com/yourusername/commitflow.git
cd commitflow
pnpm install

# Build all packages
pnpm build

# Run in development mode
pnpm dev --filter @commitflow/cli

# Run tests (when available)
pnpm test

# Link for local testing
pnpm link --global
```

## Project Structure

```
commitflow/
├── packages/
│   ├── cli/           # CLI tool
│   │   ├── src/
│   │   │   ├── commitflow.ts      # Main entry
│   │   │   ├── changelog.ts       # Changelog generation
│   │   │   ├── launchUI.ts        # Web preview
│   │   │   └── changelogState.ts  # State management
│   │   └── assets/       # UI source
│   ├── react/         # React SDK
│   │   └── src/
│   │       ├── CommitFlow.tsx
│   │       ├── Heatmap.tsx
│   │       ├── Timeline.tsx
│   │       └── Changelog.tsx
│   └── shared/        # Shared types
│       └── src/
│           └── types.ts
└── docs/              # Documentation
```

## Testing

**Unit Tests**:
```bash
# Test specific package
pnpm test --filter @commitflow/shared

# Test with coverage
pnpm test --coverage
```

**Integration Tests**:
```bash
# Test CLI commands
pnpm test:cli

# Test React components
pnpm test:react
```

**Manual Testing**:
```bash
# Test changelog generation
cd /tmp/test-repo
git init
commitflow --since "1 day ago" > stats.json
commitflow changelog

# Test UI preview
commitflow ui
```

## Submitting Changes

1. **Fork** the repository
2. **Branch** with descriptive name: `feat/heatmap-interaction`
3. **Commit** with conventional commits:
   - `feat: add day click handler to Heatmap`
   - `fix: handle missing stats.json gracefully`
   - `docs: update installation instructions`
4. **Test** your changes thoroughly
5. **PR** with clear description of changes

## Code Review Criteria

PRs are reviewed against:
- ✅ Follows code quality standards
- ✅ No new code smells
- ✅ Types fully defined
- ✅ Error handling complete
- ✅ Documentation updated
- ✅ Tests added/updated
- ✅ File size limits respected
- ✅ Unix philosophy followed

## Design Patterns Used

**CLI Package**:
- Pure functions for data transformation
- Single-responsibility modules
- Error-first callbacks
- Stream processing

**React Package**:
- Component composition
- Props interfaces exported
- Theme injection
- Lazy loading for ChangelogPage

## Performance Benchmarks

**CLI Performance**:
- Git log parsing: Single command, O(1) process spawns
- 10,000 commits: ~2 seconds
- 100,000 commits: ~15 seconds
- Memory: Constant space (stream processing)

**AI Generation**:
- Concurrency: 5 parallel requests (configurable)
- Week processing: ~5 seconds per week
- Retry logic: Exponential backoff (1s, 2s, 4s)
- Timeout: 60 seconds per request

## Documentation

**User-facing docs** (README.md):
- Quick start guide
- Common use cases
- Installation instructions
- Links to detailed docs

**Developer docs** (CONTRIBUTING.md):
- Code quality standards
- Architecture principles
- Development setup
- Testing guidelines

**Technical docs** (docs/*.md):
- CLI reference
- React API
- Data structures
- Pipeline integration

## Questions?

- Open an issue for bugs or feature requests
- Start a discussion for design questions
- Check existing issues before creating new ones

## License

By contributing, you agree that your contributions will be licensed under the MIT License.
