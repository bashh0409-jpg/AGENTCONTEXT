# Architecture

AgentContext follows **clean architecture** with clear boundaries between scanning, indexing, summarization, and agent delivery.

## Layer diagram

```mermaid
flowchart TB
  CLI[CLI] --> Core[Core Engine]
  SDK[SDK consumers] --> Core
  Core --> Scanner[Scanner]
  Core --> Embeddings[Embeddings Pipeline]
  Core --> Summarizer[Summarizer]
  Core --> Adapters[Agent Adapters]
  Embeddings --> VectorStore[Vector Store SQLite]
  Scanner --> Frameworks[Framework Plugins]
  Core --> Memory[.agent memory files]
```

## Core engine (`agent-context`)

`createContextEngine()` composes:

- `CodebaseScanner` — file walk + AST extraction
- `EmbeddingsPipeline` — chunk → embed → store
- `VectorStoreRepository` — SQLite persistence + similarity search
- `PromptCompressor` — token-efficient summaries
- `WatchService` — chokidar-based incremental updates
- Plugin registry — user and built-in framework plugins

## Data flow

1. **Scan** — Walker collects files → AST parser extracts symbols → framework plugins enrich → edges stored
2. **Index** — Chunker splits files → embedding provider vectors → SQLite `embeddings` table
3. **Query** — Question embedded → cosine similarity over chunks → ranked `QueryResult[]`
4. **Summarize** — Scan + rules + memory → compressed markdown context
5. **Sync** — Adapters format and write agent-specific config files

## SQLite schema

| Table | Purpose |
|-------|---------|
| `files` | Indexed file metadata + hashes |
| `chunks` | Code segments with line ranges |
| `embeddings` | Float vectors per chunk |
| `summaries` | Cached compressed context |
| `dependencies` | Import/route edges per scan |
| `scans` | Scan history |

Migrations live in `@agent-context/vector-store`.

## Embedding providers

| Provider | Mode | Dimension |
|----------|------|-----------|
| `local` | Offline feature hashing | 384 |
| `openai` | API `text-embedding-3-small` | 1536 |

Pluggable via `createEmbeddingProvider()`.

## Extensibility

- **Framework plugins** — `@agent-context/frameworks`
- **Custom plugins** — `definePlugin()` + `engine.registerPlugin()`
- **Agent adapters** — `@agent-context/agent-adapters`

## Future: distributed indexing

Interfaces are designed so scan workers and vector stores can run remotely. The current implementation is **local-first** with optional cloud sync planned.
