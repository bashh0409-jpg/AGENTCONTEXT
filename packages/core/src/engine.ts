import { randomUUID } from "node:crypto";
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { CodebaseScanner } from "@agent-context/scanner";
import {
  createEmbeddingProvider,
  EmbeddingsPipeline,
} from "@agent-context/embeddings";
import { VectorStoreRepository } from "@agent-context/vector-store";
import {
  PromptCompressor,
  DependencyGraphEngine,
  loadRules,
} from "@agent-context/summarizer";
import { getPluginsForFramework } from "@agent-context/frameworks";
import type {
  AgentContextPlugin,
  QueryResult,
  ScanResult,
} from "@agent-context/shared";
import { loadProjectMemory } from "./memory.js";
import { resolveConfig, type CreateEngineOptions } from "./config.js";
import { WatchService } from "./watch.js";

export interface ContextEngine {
  scan(): Promise<ScanResult>;
  summarize(): Promise<string>;
  query(question: string, limit?: number): Promise<QueryResult[]>;
  watch(): Promise<() => void>;
  doctor(): Promise<{ ok: boolean; issues: string[] }>;
  getCompressedContext(): Promise<string>;
  registerPlugin(plugin: AgentContextPlugin): void;
  close(): void;
}

export function createContextEngine(
  options: CreateEngineOptions = {},
): ContextEngine {
  const config = resolveConfig(options);
  const store = new VectorStoreRepository(config.dbPath);
  const provider = createEmbeddingProvider(
    config.embeddingProvider,
    config.openaiApiKey,
  );
  const pipeline = new EmbeddingsPipeline(store, provider);
  const compressor = new PromptCompressor();
  const graphEngine = new DependencyGraphEngine();
  const plugins: AgentContextPlugin[] = [];
  let lastScan: ScanResult | null = null;

  const scanner = new CodebaseScanner({
    rootDir: config.rootDir,
    ignorePatterns: config.ignorePatterns,
    maxFileSize: config.maxFileSize,
  });

  return {
    async scan() {
      const scanId = randomUUID();
      await store.createScan(scanId);

      let result = await scanner.scan();

      const frameworkPlugins = getPluginsForFramework(result.framework);
      for (const plugin of [...frameworkPlugins, ...plugins]) {
        if (plugin.scan) {
          const partial = await plugin.scan({ rootDir: config.rootDir });
          result = mergeScanResults(result, partial);
        }
      }

      const files = await scanner.walk();
      const edges = scanner.getEdgesFromScan(files);
      await store.insertDependencies(scanId, edges);

      const graph = graphEngine.build(edges);
      mkdirSync(config.agentDir, { recursive: true });
      writeFileSync(
        join(config.agentDir, "dependency-graph.mmd"),
        graph.mermaid,
        "utf-8",
      );
      writeFileSync(
        join(config.cacheDir, "scan-result.json"),
        JSON.stringify(result, null, 2),
        "utf-8",
      );

      await pipeline.indexFiles(
        files.map((f) => ({
          id: randomUUID(),
          path: f.relativePath,
          content: f.content,
          hash: f.hash,
          size: f.size,
          language: f.language,
        })),
      );

      await store.completeScan(scanId, result.framework, result.fileCount);
      lastScan = result;
      return result;
    },

    async summarize() {
      if (!lastScan) {
        await this.scan();
      }
      const scan = lastScan!;
      const rules = loadRules(config.agentDir);
      const memory = loadProjectMemory(config.agentDir);
      const deps = await store.getDependencies();
      const compressed = compressor.compress(scan, rules, memory, deps);
      await store.upsertSummary("project", "compressed", compressed.summary, compressed.tokenEstimate);
      return compressed.summary;
    },

    async query(question: string, limit = 8) {
      const vector = await provider.embed(question);
      return store.searchSimilar(vector, limit);
    },

    async watch() {
      const service = new WatchService(config, {
        onChange: async () => {
          await this.scan();
        },
      });
      return service.start();
    },

    async doctor() {
      const issues: string[] = [];
      const fileCount = await store.getFileCount();
      if (fileCount === 0) {
        issues.push("Vector store is empty. Run: agent-context scan");
      }
      const rules = loadRules(config.agentDir);
      if (rules.length === 0) issues.push("No rules in .agent/rules.md");
      return { ok: issues.length === 0, issues };
    },

    async getCompressedContext() {
      return this.summarize();
    },

    registerPlugin(plugin: AgentContextPlugin) {
      plugins.push(plugin);
    },

    close() {
      store.close();
    },
  };
}

function mergeScanResults(
  base: ScanResult,
  partial: Partial<ScanResult>,
): ScanResult {
  return {
    ...base,
    routes: [...base.routes, ...(partial.routes ?? [])],
    apis: [...base.apis, ...(partial.apis ?? [])],
    models: [...base.models, ...(partial.models ?? [])],
    dependencies: [...new Set([...base.dependencies, ...(partial.dependencies ?? [])])],
    components: [...(base.components ?? []), ...(partial.components ?? [])],
    hooks: [...(base.hooks ?? []), ...(partial.hooks ?? [])],
  };
}

export async function findRelevantFiles(
  engine: ContextEngine,
  query: string,
  limit?: number,
): Promise<QueryResult[]> {
  return engine.query(query, limit);
}
