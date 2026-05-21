import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import type { Rule } from "@agent-context/shared";
import { hashContent } from "@agent-context/shared";

export function parseRulesFile(filePath: string): Rule[] {
  if (!existsSync(filePath)) return [];

  const content = readFileSync(filePath, "utf-8");
  const rules: Rule[] = [];
  const lines = content.split("\n");
  let priority = 100;
  let buffer: string[] = [];

  const flush = () => {
    const text = buffer.join("\n").trim();
    if (text && !text.startsWith("#")) {
      rules.push({
        id: hashContent(text),
        content: text.startsWith("-") ? text : `- ${text}`,
        priority,
        source: filePath,
      });
      priority--;
    }
    buffer = [];
  };

  for (const line of lines) {
    if (line.startsWith("#")) continue;
    if (line.trim() === "") {
      flush();
      continue;
    }
    if (line.trim().startsWith("-")) {
      flush();
      buffer.push(line.trim());
      flush();
    } else {
      buffer.push(line.trim());
    }
  }
  flush();

  return rules;
}

export function loadRules(agentDir: string): Rule[] {
  const rulesPath = join(agentDir, "rules.md");
  return parseRulesFile(rulesPath);
}
