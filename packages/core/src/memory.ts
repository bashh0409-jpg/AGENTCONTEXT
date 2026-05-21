import { readFileSync, existsSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { MEMORY_FILES, type ProjectMemory } from "@agent-context/shared";

const TEMPLATES: Record<string, string> = {
  "project.md": `# Project

Describe the project goals, users, and core value proposition.

`,
  "architecture.md": `# Architecture

Document high-level system design, services, and data flow.

`,
  "tasks.md": `# Tasks

Active work items and backlog for AI agents.

`,
  "decisions.md": `# Decisions

Record architectural and product decisions (ADRs).

`,
  "glossary.md": `# Glossary

Domain terms and definitions.

`,
  "rules.md": `# Coding Rules

- Use TypeScript only
- Follow existing patterns in the codebase
- Prefer small, focused changes
- Add tests for behavior changes

`,
};

export function initAgentDirectory(agentDir: string): void {
  mkdirSync(agentDir, { recursive: true });
  mkdirSync(join(agentDir, "cache"), { recursive: true });

  for (const file of MEMORY_FILES) {
    const path = join(agentDir, file);
    if (!existsSync(path)) {
      writeFileSync(path, TEMPLATES[file] ?? `# ${file}\n\n`, "utf-8");
    }
  }

  const rulesPath = join(agentDir, "rules.md");
  if (!existsSync(rulesPath)) {
    writeFileSync(rulesPath, TEMPLATES["rules.md"]!, "utf-8");
  }
}

export function loadProjectMemory(agentDir: string): ProjectMemory {
  const read = (file: string): string | undefined => {
    const path = join(agentDir, file);
    if (!existsSync(path)) return undefined;
    return readFileSync(path, "utf-8");
  };

  return {
    project: read("project.md"),
    architecture: read("architecture.md"),
    tasks: read("tasks.md"),
    decisions: read("decisions.md"),
    glossary: read("glossary.md"),
  };
}
