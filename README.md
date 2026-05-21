# AgentContext

**Universal AI project context engine** — gives coding agents deep, reliable understanding of your codebase without dumping entire repositories into prompts.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D20-brightgreen)](package.json)

Works with [Cursor](https://cursor.com), [Claude Code](https://www.anthropic.com/claude-code), [Continue](https://continue.dev), [Cline](https://cline.bot), [Windsurf](https://windsurf.com), and any agent that reads project rules or context files.

## The problem

AI coding tools lose context over time. They hallucinate architecture, miss business rules, and re-discover the same patterns every session. **AgentContext** builds structured, searchable, compressed project intelligence locally — architecture, routes, dependencies, rules, and semantic code search.

## Quick start

```bash
# From npm (when published)
npx agent-context init

# From this monorepo
pnpm install && pnpm build
pnpm --filter @agent-context/cli exec agent-context init
```

Initialize with a Cursor adapter:

```bash
agent-context init --agent cursor
```

Query your codebase:

```bash
agent-context query "how authentication works"
```

Generate compressed context for agents:

```bash
agent-context summarize
```

## CLI commands

| Command | Description |
|---------|-------------|
| `init` | Create `.agent/` memory, scan, and index |
| `scan` | Scan codebase and update SQLite index |
| `summarize` | Output token-efficient project summary |
| `query <question>` | Semantic search over indexed code |
| `watch` | Re-index on file changes |
| `doctor` | Health check for setup |
| `sync` | Push context to agent adapters |

## SDK

```ts
import { createContextEngine } from "agent-context";

const engine = createContextEngine({ rootDir: process.cwd() });

await engine.scan();

const result = await engine.query("How does authentication work?");

const summary = await engine.summarize();
```

See [examples/sdk-usage.ts](./examples/sdk-usage.ts).

## Project layout

After `init`, your repo contains:

```txt
.agent/
  project.md          # Goals & product context
  architecture.md     # System design notes
  tasks.md            # Active work for agents
  decisions.md        # ADRs
  glossary.md         # Domain terms
  rules.md            # Coding rules (prioritized)
  cache/              # SQLite + scan artifacts
```

## Features

- **Intelligent scanner** — AST parsing, framework detection (Next.js, React, Express, NestJS, Vite, Laravel, Django)
- **Rules engine** — Parses `.agent/rules.md` with priority
- **Semantic search** — Local embeddings (offline) + optional OpenAI
- **Dependency graphs** — JSON + Mermaid (`dependency-graph.mmd`)
- **Prompt compression** — Token-efficient summaries
- **Multi-agent adapters** — Cursor, Continue, Claude Code, Cline, Windsurf, OpenAI Agents
- **Watch mode** — Incremental re-indexing
- **Plugin system** — `definePlugin({ scan, summarize })`

## Monorepo packages

| Package | Description |
|---------|-------------|
| `agent-context` | Core SDK (`createContextEngine`) |
| `@agent-context/cli` | CLI binary |
| `@agent-context/scanner` | Codebase walker + AST |
| `@agent-context/embeddings` | Chunking + embedding providers |
| `@agent-context/vector-store` | SQLite vector index |
| `@agent-context/summarizer` | Compression + dependency graphs |
| `@agent-context/agent-adapters` | Agent integrations |
| `@agent-context/frameworks` | Built-in framework plugins |
| `@agent-context/shared` | Types & utilities |

## Configuration

Environment variables:

- `OPENAI_API_KEY` — Enable OpenAI embeddings (`embeddingProvider: "openai"`)

```ts
createContextEngine({
  rootDir: "/path/to/project",
  embeddingProvider: "local", // default — works offline
  ignorePatterns: ["node_modules", "dist"],
});
```

## Plugins

```ts
import { definePlugin } from "agent-context";

export default definePlugin({
  name: "my-plugin",
  async scan(ctx) {
    return { apis: [{ path: "/webhook", method: "POST", file: "api/webhook.ts" }] };
  },
  async summarize(ctx) {
    return "Custom SaaS billing domain";
  },
});
```

Register at runtime:

```ts
engine.registerPlugin(myPlugin);
```

## Documentation

- [Getting started](./docs/getting-started.md)
- [Architecture](./docs/architecture.md)
- [Plugins](./docs/plugins.md)

## Development

```bash
pnpm install
pnpm build
pnpm --filter @agent-context/cli exec agent-context doctor
```

## License

MIT © AgentContext Contributors
