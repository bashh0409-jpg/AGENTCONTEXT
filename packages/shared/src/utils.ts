import { createHash } from "node:crypto";
import { relative, normalize } from "node:path";

export function hashContent(content: string): string {
  return createHash("sha256").update(content).digest("hex").slice(0, 16);
}

export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

export function normalizePath(root: string, filePath: string): string {
  return normalize(relative(root, filePath)).replace(/\\/g, "/");
}

export function matchesIgnore(
  relPath: string,
  patterns: string[],
): boolean {
  const normalized = relPath.replace(/\\/g, "/");
  for (const pattern of patterns) {
    if (pattern.includes("*")) {
      const regex = new RegExp(
        "^" + pattern.replace(/\./g, "\\.").replace(/\*/g, ".*") + "$",
      );
      if (regex.test(normalized) || normalized.includes(pattern.replace("*", ""))) {
        return true;
      }
    } else if (
      normalized === pattern ||
      normalized.startsWith(`${pattern}/`) ||
      normalized.includes(`/${pattern}/`)
    ) {
      return true;
    }
  }
  return false;
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i]! * b[i]!;
    normA += a[i]! * a[i]!;
    normB += b[i]! * b[i]!;
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}
