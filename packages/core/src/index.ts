export { createContextEngine, findRelevantFiles, type ContextEngine } from "./engine.js";
export { resolveConfig, type CreateEngineOptions } from "./config.js";
export { initAgentDirectory, loadProjectMemory } from "./memory.js";
export type {
  ScanResult,
  QueryResult,
  Rule,
  AgentContextPlugin,
  AgentContextConfig,
} from "@agent-context/shared";
export { definePlugin } from "@agent-context/shared";
