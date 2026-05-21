export const AGENT_DIR = ".agent";
export const RULES_FILE = "rules.md";
export const CACHE_DIR = "cache";
export const DB_FILENAME = "agent-context.db";

export const MEMORY_FILES = [
  "project.md",
  "architecture.md",
  "tasks.md",
  "decisions.md",
  "glossary.md",
] as const;

export const SCANNABLE_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".py",
  ".php",
  ".rb",
  ".go",
  ".rs",
  ".vue",
  ".svelte",
  ".md",
  ".json",
]);

export const EMBEDDING_DIMENSION = 384;
