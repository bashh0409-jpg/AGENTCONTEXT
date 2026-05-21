import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { BaseAdapter, type AgentContextPayload } from "./base.js";

export class ClaudeCodeAdapter extends BaseAdapter {
  name = "claude-code";

  async writeConfig(rootDir: string, payload: AgentContextPayload): Promise<void> {
    const dir = join(rootDir, ".claude");
    mkdirSync(dir, { recursive: true });
    writeFileSync(
      join(dir, "CLAUDE.md"),
      `${payload.systemPrompt}\n\n## Rules\n\nSee .agent/rules.md for coding standards.\n`,
      "utf-8",
    );
  }
}
