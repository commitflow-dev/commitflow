# Commitflow - Unix Philosophy Compliant

## 完成状态

✅ Monorepo 结构搭建完成
✅ CLI 工具实现（parse + aggregate）
✅ React SDK 实现（Heatmap + Timeline）
✅ 所有包构建成功

## 项目结构

```
commitflow/
├── packages/
│   ├── cli/              # Unix CLI 工具
│   │   ├── dist/
│   │   │   ├── parse.js      # git log → JSON Lines
│   │   │   └── aggregate.js  # JSON Lines → Statistics
│   │   └── src/
│   │
│   ├── react/            # React 19 SDK
│   │   ├── dist/
│   │   │   ├── CommitFlow.js
│   │   │   ├── Heatmap.js
│   │   │   ├── Timeline.js
│   │   │   └── style.css
│   │   └── src/
│   │
│   └── shared/           # TypeScript 类型定义
│       └── dist/
│           └── types.d.ts
├── docs/                 # 文档和示例
└── pnpm-workspace.yaml
```

## 使用方法

### 1. 全局安装（可选）

```bash
# 安装到系统路径
pnpm run link:global

# 然后可以直接使用
commitflow-parse --since "30 days ago" | commitflow-aggregate
```

### 2. 在项目中使用

```bash
# 生成统计数据
pnpm run test-cli > stats.json

# 或者直接使用
node packages/cli/dist/parse.js --cwd /path/to/repo | \
  node packages/cli/dist/aggregate.js > stats.json
```

### 3. React 集成

```tsx
import { CommitFlow } from '@commitflow/react';
import '@commitflow/react/style.css';
import data from './stats.json';

function App() {
  return <CommitFlow data={data} theme="dark" />;
}
```

## 设计原则 - Unix Philosophy

### 1. Do One Thing Well
- `commitflow-parse`: 只做 git log 解析
- `commitflow-aggregate`: 只做数据聚合
- `@commitflow/react`: 只做 UI 渲染

### 2. Text Streams
- 所有工具使用 stdin/stdout
- JSON Lines 格式（一行为一个 JSON 对象）
- 易于与 `jq`, `grep`, `sort` 等工具组合

### 3. Filters & Pipes
```bash
# 找出最活跃的一天
commitflow-parse | \
  commitflow-aggregate | \
  jq -r '.contributions | to_entries[] | "\(.key) \(.value | length)"' | \
  sort -k2 -rn | head -1
```

### 4. Silence is Golden
- stdout 只输出数据
- stderr 输出日志和错误
- 无 "Welcome" 消息

### 5. Scriptability
- 所有配置通过命令行参数
- 无交互式提示
- 完全可脚本化

## 架构亮点

1. **纯函数设计** - 每个组件都是纯函数，无副作用
2. **组合模式** - React 组件可组合使用
3. **类型安全** - 完整的 TypeScript 类型定义
4. **零运行时依赖** - CLI 工具不依赖任何外部库

## 下一步

- [ ] 在有 git 历史的项目中测试 CLI
- [ ] 添加单元测试
- [ ] 发布到 npm
- [ ] 创建在线演示
