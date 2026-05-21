export { BaseAdapter, type AgentAdapter, type AgentContextPayload } from "./base.js";
export { CursorAdapter } from "./cursor.js";
export { ContinueAdapter } from "./continue.js";
export { ClaudeCodeAdapter } from "./claude-code.js";
export { ClineAdapter } from "./cline.js";
export { WindsurfAdapter } from "./windsurf.js";
export { OpenAIAgentsAdapter } from "./openai-agents.js";

import type { ContextEngine } from "agent-context";
import type { AgentAdapter } from "./base.js";
import { CursorAdapter } from "./cursor.js";
import { ContinueAdapter } from "./continue.js";
import { ClaudeCodeAdapter } from "./claude-code.js";
import { ClineAdapter } from "./cline.js";
import { WindsurfAdapter } from "./windsurf.js";
import { OpenAIAgentsAdapter } from "./openai-agents.js";

export const adapters: Record<string, () => AgentAdapter> = {
  cursor: () => new CursorAdapter(),
  continue: () => new ContinueAdapter(),
  "claude-code": () => new ClaudeCodeAdapter(),
  cline: () => new ClineAdapter(),
  windsurf: () => new WindsurfAdapter(),
  "openai-agents": () => new OpenAIAgentsAdapter(),
};

export async function injectContext(
  engine: ContextEngine,
  agent: keyof typeof adapters | string,
  rootDir: string,
): Promise<void> {
  const factory = adapters[agent];
  if (!factory) throw new Error(`Unknown agent adapter: ${agent}`);
  const adapter = factory();
  const payload = await adapter.format(engine);
  if (adapter.writeConfig) {
    await adapter.writeConfig(rootDir, payload);
  }
}
