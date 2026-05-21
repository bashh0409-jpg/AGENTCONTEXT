import type { DependencyEdge, ProjectMemory, Rule, ScanResult } from "@agent-context/shared";
import { estimateTokens } from "@agent-context/shared";

export interface CompressedContext {
  summary: string;
  architecture: string;
  rules: string;
  tokenEstimate: number;
}

export class PromptCompressor {
  compress(
    scan: ScanResult,
    rules: Rule[],
    memory: ProjectMemory,
    dependencies?: DependencyEdge[],
  ): CompressedContext {
    const lines: string[] = [];
    lines.push(this.buildProjectSummary(scan));
    lines.push("");
    lines.push(this.buildArchitectureSection(scan, dependencies));
    lines.push("");
    if (rules.length > 0) {
      lines.push("## Coding Rules");
      const sorted = [...rules].sort((a, b) => b.priority - a.priority);
      for (const rule of sorted) {
        lines.push(rule.content.trim());
      }
      lines.push("");
    }
    if (memory.project) {
      lines.push("## Project Goals");
      lines.push(memory.project.trim());
      lines.push("");
    }
    if (memory.decisions) {
      lines.push("## Key Decisions");
      lines.push(memory.decisions.trim());
      lines.push("");
    }

    const summary = lines.join("\n").trim();
    const architecture = this.buildArchitectureSection(scan, dependencies);
    const rulesText = rules.map((r) => r.content).join("\n");
    const full = `${summary}\n\n${architecture}\n\n${rulesText}`;

    return {
      summary,
      architecture,
      rules: rulesText,
      tokenEstimate: estimateTokens(full),
    };
  }

  private buildProjectSummary(scan: ScanResult): string {
    const parts: string[] = ["This project uses:"];
    parts.push(`- Framework: ${scan.framework}`);

    if (scan.authSystems?.length) {
      parts.push(`- Authentication: ${scan.authSystems.join(", ")}`);
    }
    if (scan.stateManagement?.length) {
      parts.push(`- State: ${scan.stateManagement.join(", ")}`);
    }
    if (scan.models.length) {
      const orms = [...new Set(scan.models.map((m) => m.orm).filter(Boolean))];
      if (orms.length) parts.push(`- ORM/Models: ${orms.join(", ")} (${scan.models.length} models)`);
    }
    if (scan.routes.length) {
      parts.push(`- Routes: ${scan.routes.length} pages`);
    }
    if (scan.apis.length) {
      parts.push(`- API endpoints: ${scan.apis.length}`);
    }
    if (scan.dependencies.length) {
      const keyDeps = scan.dependencies
        .filter((d) => !d.startsWith(".") && !d.startsWith("@/"))
        .slice(0, 15);
      if (keyDeps.length) {
        parts.push(`- Key dependencies: ${keyDeps.join(", ")}`);
      }
    }

    parts.push(`- Files indexed: ${scan.fileCount}`);
    return parts.join("\n");
  }

  private buildArchitectureSection(
    scan: ScanResult,
    dependencies?: DependencyEdge[],
  ): string {
    const lines: string[] = ["## Architecture"];

    if (scan.routes.length > 0) {
      lines.push("### Routes (sample)");
      for (const route of scan.routes.slice(0, 10)) {
        lines.push(`- ${route.path} → ${route.file}`);
      }
    }

    if (scan.apis.length > 0) {
      lines.push("### API (sample)");
      for (const api of scan.apis.slice(0, 10)) {
        lines.push(`- ${api.method} ${api.path} → ${api.file}`);
      }
    }

    if (scan.models.length > 0) {
      lines.push("### Data Models");
      for (const model of scan.models.slice(0, 10)) {
        lines.push(`- ${model.name} (${model.orm ?? "unknown"}) in ${model.file}`);
      }
    }

    if (dependencies && dependencies.length > 0) {
      lines.push("### Dependency Flow (sample)");
      for (const edge of dependencies.slice(0, 20)) {
        lines.push(`- ${edge.from} → ${edge.to} [${edge.kind}]`);
      }
    }

    return lines.join("\n");
  }
}
