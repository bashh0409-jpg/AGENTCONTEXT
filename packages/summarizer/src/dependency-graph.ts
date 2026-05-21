import type { DependencyEdge } from "@agent-context/shared";

export interface DependencyGraphOutput {
  nodes: Array<{ id: string; label: string }>;
  edges: DependencyEdge[];
  mermaid: string;
  json: string;
}

export class DependencyGraphEngine {
  build(edges: DependencyEdge[]): DependencyGraphOutput {
    const nodeSet = new Set<string>();
    for (const edge of edges) {
      nodeSet.add(edge.from);
      nodeSet.add(edge.to);
    }

    const nodes = [...nodeSet].map((id) => ({
      id,
      label: id.split("/").pop() ?? id,
    }));

    const mermaid = this.toMermaid(edges);
    return {
      nodes,
      edges,
      mermaid,
      json: JSON.stringify({ nodes, edges }, null, 2),
    };
  }

  toMermaid(edges: DependencyEdge[]): string {
    const lines = ["flowchart LR"];
    const seen = new Set<string>();

    for (const edge of edges.slice(0, 100)) {
      const from = this.sanitizeId(edge.from);
      const to = this.sanitizeId(edge.to);
      const key = `${from}->${to}`;
      if (seen.has(key)) continue;
      seen.add(key);
      lines.push(`  ${from}["${this.shortLabel(edge.from)}"] -->|${edge.kind}| ${to}["${this.shortLabel(edge.to)}"]`);
    }

    return lines.join("\n");
  }

  private sanitizeId(id: string): string {
    return id.replace(/[^a-zA-Z0-9_]/g, "_").slice(0, 40);
  }

  private shortLabel(id: string): string {
    const parts = id.split("/");
    return parts.slice(-2).join("/") || id;
  }
}
