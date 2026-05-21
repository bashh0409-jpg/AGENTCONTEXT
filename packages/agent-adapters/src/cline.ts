import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { BaseAdapter, type AgentContextPayload } from "./base.js";

export class ClineAdapter extends BaseAdapter {
  name = "cline";

  async writeConfig(rootDir: string, payload: AgentContextPayload): Promise<void> {
    mkdirSync(join(rootDir, ".cline"), { recursive: true });
    writeFileSync(
      join(rootDir, ".cline", "agent-context.md"),
      payload.systemPrompt,
      "utf-8",
    );
  }
}
