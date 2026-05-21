import type { ScanResult } from "./types.js";

export interface PluginContext {
  rootDir: string;
}

export interface AgentContextPlugin {
  name: string;
  version?: string;
  frameworks?: string[];
  scan?(ctx: PluginContext): Promise<Partial<ScanResult>>;
  summarize?(ctx: PluginContext, scan: ScanResult): Promise<string>;
  onFileChange?(ctx: PluginContext, path: string): Promise<void>;
}

export function definePlugin(plugin: AgentContextPlugin): AgentContextPlugin {
  return plugin;
}
