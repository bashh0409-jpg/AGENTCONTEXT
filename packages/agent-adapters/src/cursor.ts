import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import type { ContextEngine } from "agent-context";
import { BaseAdapter, type AgentContextPayload } from "./base.js";

export class CursorAdapter extends BaseAdapter {
  name = "cursor";

  async writeConfig(rootDir: string, payload: AgentContextPayload): Promise<void> {
    const rulesDir = join(rootDir, ".cursor", "rules");
    mkdirSync(rulesDir, { recursive: true });
    writeFileSync(
      join(rulesDir, "agent-context.mdc"),
      `---
description: Auto-generated project context from AgentContext
globs: ["**/*"]
alwaysApply: true
---

${payload.systemPrompt}
`,
      "utf-8",
    );
  }

  async format(engine: ContextEngine) {
    const payload = await super.format(engine);
    return payload;
  }
}
