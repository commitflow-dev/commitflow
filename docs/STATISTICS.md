# 新增功能：文件和代码行统计

## 统计数据

现在 commitflow 会统计每天的：

- **改动文件数** - 每个提交修改的文件列表
- **新增行数** - 每个提交新增的代码行数
- **删除行数** - 每个提交删除的代码行数

## 输出格式

### 单个提交（JSON Lines）

```json
{
  "hash": "abc123",
  "author": "Linus",
  "email": "linus@example.com",
  "timestamp": 1735689600,
  "message": "Add file statistics",
  "additions": 28,
  "deletions": 7,
  "files": [
    "packages/cli/src/parse.ts",
    "packages/cli/src/aggregate.ts",
    "packages/react/src/Heatmap.tsx"
  ]
}
```

### 聚合数据（JSON）

```json
{
  "repo": "/path/to/repo",
  "dateRange": {"start": 1735689600, "end": 1735689700},
  "contributions": {
    "2025-01-01": {
      "Linus": {
        "count": 2,
        "additions": 18,
        "deletions": 8,
        "files": ["file1.ts", "file2.ts", "file3.ts"],
        "commits": [...]
      }
    }
  },
  "metadata": {
    "totalCommits": 5,
    "totalAuthors": 2,
    "totalAdditions": 150,
    "totalDeletions": 45,
    "totalFiles": 12
  }
}
```

## 使用示例

```bash
# 查看总代码行变化
commitflow | jq '{additions: .metadata.totalAdditions, deletions: .metadata.totalDeletions}'

# 查看某个作者的代码贡献
commitflow --author "Linus" | jq '.contributions | to_entries[] | {date: .key, additions: .value.Linus.additions}'

# 找出改动最多的文件
commitflow --format jsonl | jq '.files' | flatten | uniq -c | sort -rn | head -10

# 统计每天的代码行变化
commitflow | jq '.contributions | to_entries[] | {date: .key, additions: (.value | map_values(.additions) | add)}'
```

## 性能说明

commitflow 会并行获取每个提交的文件统计（使用 `git show --numstat`）。

对于大型仓库（1000+ commits），可能需要几秒钟时间。

## 测试

新增 6 个测试用例：
- ✅ 解析 git numstat 输出
- ✅ 处理二进制文件
- ✅ 聚合文件统计
- ✅ 计算总行数变化
- ✅ 统计唯一文件数

运行测试：
```bash
pnpm test -- --run packages/cli/src/stats.test.ts
```
