import type { ContextEngine } from "agent-context";
import type { QueryResult } from "@agent-context/shared";

export interface AgentContextPayload {
  systemPrompt: string;
  rules: string;
  summary: string;
  retrievalTool?: {
    name: string;
    description: string;
    query: (q: string) => Promise<QueryResult[]>;
  };
}

export interface AgentAdapter {
  name: string;
  format(engine: ContextEngine): Promise<AgentContextPayload>;
  writeConfig?(rootDir: string, payload: AgentContextPayload): Promise<void>;
}

export abstract class BaseAdapter implements AgentAdapter {
  abstract name: string;

  async format(engine: ContextEngine): Promise<AgentContextPayload> {
    const summary = await engine.getCompressedContext();
    return {
      systemPrompt: this.buildSystemPrompt(summary),
      rules: "",
      summary,
      retrievalTool: {
        name: "agent_context_search",
        description: "Search the codebase semantically for relevant files and code",
        query: (q) => engine.query(q),
      },
    };
  }

  protected buildSystemPrompt(summary: string): string {
    return [
      "# Project Context (AgentContext)",
      "",
      "Use the following project intelligence when making changes:",
      "",
      summary,
      "",
      "Always follow .agent/rules.md and project memory in .agent/",
    ].join("\n");
  }
}
