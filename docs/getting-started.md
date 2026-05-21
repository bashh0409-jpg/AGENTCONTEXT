# Getting started

## Install

```bash
npx agent-context init
```

Or link from source:

```bash
git clone <repo>
cd AgentContext
pnpm install && pnpm build
pnpm link --global @agent-context/cli
```

## First scan

`init` runs an initial scan automatically. To re-scan:

```bash
agent-context scan
```

This will:

1. Walk the repository (respecting ignore patterns)
2. Detect your framework
3. Parse TypeScript/JavaScript ASTs for routes, APIs, models
4. Chunk files and store embeddings in `.agent/cache/agent-context.db`
5. Write `scan-result.json` and `dependency-graph.mmd`

## Define coding rules

Edit `.agent/rules.md`:

```md
# Coding Rules

- Use TypeScript only
- Use Tailwind
- Use App Router
- Never use axios
- Use server actions
- Use zod validation
```

Rules are prioritized and injected into agent adapters on `sync`.

## Semantic search

```bash
agent-context query "payment retry logic"
```

Returns files, code chunks, and relevance scores from the local vector index.

## Sync to your AI tool

```bash
agent-context sync --agent cursor
agent-context sync --all
```

| Agent | Output |
|-------|--------|
| Cursor | `.cursor/rules/agent-context.mdc` |
| Continue | `.continue/agent-context.json` |
| Claude Code | `.claude/CLAUDE.md` |
| Cline | `.cline/agent-context.md` |
| Windsurf | `.windsurf/rules.md` |

## Watch mode

```bash
agent-context watch
```

Debounced re-scan on file changes — keeps embeddings and summaries fresh during active development.

## SDK integration

```ts
import { createContextEngine, findRelevantFiles } from "agent-context";

const engine = createContextEngine();
await engine.scan();

const hits = await findRelevantFiles(engine, "stripe webhook handler", 5);
```
