import { z } from "zod";

export const FrameworkSchema = z.enum([
  "nextjs",
  "react",
  "express",
  "nestjs",
  "vite",
  "laravel",
  "django",
  "unknown",
]);
export type Framework = z.infer<typeof FrameworkSchema>;

export const RouteInfoSchema = z.object({
  path: z.string(),
  method: z.string().optional(),
  file: z.string(),
  handler: z.string().optional(),
  type: z.enum(["page", "api", "middleware", "static"]).optional(),
});
export type RouteInfo = z.infer<typeof RouteInfoSchema>;

export const ApiEndpointSchema = z.object({
  path: z.string(),
  method: z.string(),
  file: z.string(),
  handler: z.string().optional(),
});
export type ApiEndpoint = z.infer<typeof ApiEndpointSchema>;

export const ModelInfoSchema = z.object({
  name: z.string(),
  file: z.string(),
  fields: z.array(z.string()).optional(),
  orm: z.string().optional(),
});
export type ModelInfo = z.infer<typeof ModelInfoSchema>;

export const DependencyNodeSchema = z.object({
  id: z.string(),
  path: z.string(),
  type: z.enum(["file", "module", "service", "component", "hook", "middleware"]),
  label: z.string().optional(),
});
export type DependencyNode = z.infer<typeof DependencyNodeSchema>;

export const DependencyEdgeSchema = z.object({
  from: z.string(),
  to: z.string(),
  kind: z.enum(["import", "call", "route", "data"]),
});
export type DependencyEdge = z.infer<typeof DependencyEdgeSchema>;

export const ScanResultSchema = z.object({
  framework: FrameworkSchema,
  routes: z.array(RouteInfoSchema),
  apis: z.array(ApiEndpointSchema),
  models: z.array(ModelInfoSchema),
  dependencies: z.array(z.string()),
  components: z.array(z.string()).optional(),
  hooks: z.array(z.string()).optional(),
  services: z.array(z.string()).optional(),
  middleware: z.array(z.string()).optional(),
  envVars: z.array(z.string()).optional(),
  authSystems: z.array(z.string()).optional(),
  stateManagement: z.array(z.string()).optional(),
  providers: z.array(z.string()).optional(),
  scannedAt: z.string(),
  fileCount: z.number(),
});
export type ScanResult = z.infer<typeof ScanResultSchema>;

export const RuleSchema = z.object({
  id: z.string(),
  content: z.string(),
  priority: z.number().default(0),
  source: z.string(),
});
export type Rule = z.infer<typeof RuleSchema>;

export const ChunkSchema = z.object({
  id: z.string(),
  fileId: z.string(),
  path: z.string(),
  content: z.string(),
  startLine: z.number(),
  endLine: z.number(),
  tokenEstimate: z.number(),
});
export type Chunk = z.infer<typeof ChunkSchema>;

export const QueryResultSchema = z.object({
  path: z.string(),
  summary: z.string().optional(),
  content: z.string(),
  score: z.number(),
  startLine: z.number().optional(),
  endLine: z.number().optional(),
});
export type QueryResult = z.infer<typeof QueryResultSchema>;

export const ProjectMemorySchema = z.object({
  project: z.string().optional(),
  architecture: z.string().optional(),
  tasks: z.string().optional(),
  decisions: z.string().optional(),
  glossary: z.string().optional(),
});
export type ProjectMemory = z.infer<typeof ProjectMemorySchema>;

export interface AgentContextConfig {
  rootDir: string;
  agentDir: string;
  cacheDir: string;
  dbPath: string;
  embeddingProvider?: "local" | "openai";
  openaiApiKey?: string;
  ignorePatterns: string[];
  maxFileSize: number;
}

export const DEFAULT_IGNORE_PATTERNS = [
  "node_modules",
  "dist",
  "build",
  ".next",
  ".turbo",
  "coverage",
  ".git",
  ".agent/cache",
  "*.min.js",
  "*.map",
];
