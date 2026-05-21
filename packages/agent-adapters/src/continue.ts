import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { BaseAdapter, type AgentContextPayload } from "./base.js";

export class ContinueAdapter extends BaseAdapter {
  name = "continue";

  async writeConfig(rootDir: string, payload: AgentContextPayload): Promise<void> {
    const dir = join(rootDir, ".continue");
    mkdirSync(dir, { recursive: true });
    const config = {
      systemMessage: payload.systemPrompt,
      contextProviders: [
        {
          name: "agent-context",
          params: { summary: payload.summary },
        },
      ],
    };
    writeFileSync(
      join(dir, "agent-context.json"),
      JSON.stringify(config, null, 2),
      "utf-8",
    );
  }
}
