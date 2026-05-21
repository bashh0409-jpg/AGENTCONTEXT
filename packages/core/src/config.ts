import { join } from "node:path";
import {
  AGENT_DIR,
  CACHE_DIR,
  DB_FILENAME,
  DEFAULT_IGNORE_PATTERNS,
  type AgentContextConfig,
} from "@agent-context/shared";

export interface CreateEngineOptions {
  rootDir?: string;
  embeddingProvider?: "local" | "openai";
  openaiApiKey?: string;
  ignorePatterns?: string[];
  maxFileSize?: number;
}

export function resolveConfig(options: CreateEngineOptions = {}): AgentContextConfig {
  const rootDir = options.rootDir ?? process.cwd();
  const agentDir = join(rootDir, AGENT_DIR);
  const cacheDir = join(agentDir, CACHE_DIR);

  return {
    rootDir,
    agentDir,
    cacheDir,
    dbPath: join(cacheDir, DB_FILENAME),
    embeddingProvider: options.embeddingProvider ?? "local",
    openaiApiKey: options.openaiApiKey ?? process.env.OPENAI_API_KEY,
    ignorePatterns: options.ignorePatterns ?? DEFAULT_IGNORE_PATTERNS,
    maxFileSize: options.maxFileSize ?? 512_000,
  };
}
