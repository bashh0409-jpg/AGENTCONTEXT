import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { BaseAdapter, type AgentContextPayload } from "./base.js";

export class WindsurfAdapter extends BaseAdapter {
  name = "windsurf";

  async writeConfig(rootDir: string, payload: AgentContextPayload): Promise<void> {
    const dir = join(rootDir, ".windsurf");
    mkdirSync(dir, { recursive: true });
    writeFileSync(
      join(dir, "rules.md"),
      payload.systemPrompt,
      "utf-8",
    );
  }
}
