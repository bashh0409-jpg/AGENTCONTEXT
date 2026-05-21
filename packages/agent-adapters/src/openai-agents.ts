import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import type { ContextEngine } from "agent-context";
import { BaseAdapter, type AgentContextPayload } from "./base.js";

export class OpenAIAgentsAdapter extends BaseAdapter {
  name = "openai-agents";

  async format(engine: ContextEngine): Promise<AgentContextPayload> {
    const payload = await super.format(engine);
    return {
      ...payload,
      retrievalTool: {
        name: "codebase_search",
        description: "Semantic search over indexed repository chunks",
        query: (q) => engine.query(q, 12),
      },
    };
  }

  async writeConfig(rootDir: string, payload: AgentContextPayload): Promise<void> {
    const dir = join(rootDir, ".agent", "integrations");
    mkdirSync(dir, { recursive: true });
    writeFileSync(
      join(dir, "openai-agents.json"),
      JSON.stringify(
        {
          instructions: payload.systemPrompt,
          tools: [payload.retrievalTool?.name],
        },
        null,
        2,
      ),
      "utf-8",
    );
  }
}
