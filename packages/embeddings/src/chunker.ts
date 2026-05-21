import { randomUUID } from "node:crypto";
import type { Chunk } from "@agent-context/shared";
import { estimateTokens } from "@agent-context/shared";

export interface ChunkerOptions {
  maxChunkTokens?: number;
  overlapLines?: number;
}

const DEFAULT_MAX_TOKENS = 512;
const DEFAULT_OVERLAP = 3;

export function chunkFile(
  fileId: string,
  path: string,
  content: string,
  options: ChunkerOptions = {},
): Chunk[] {
  const maxTokens = options.maxChunkTokens ?? DEFAULT_MAX_TOKENS;
  const overlap = options.overlapLines ?? DEFAULT_OVERLAP;
  const lines = content.split("\n");
  const chunks: Chunk[] = [];

  let start = 0;
  while (start < lines.length) {
    let end = start;
    let tokenCount = 0;
    const chunkLines: string[] = [];

    while (end < lines.length && tokenCount < maxTokens) {
      const line = lines[end]!;
      chunkLines.push(line);
      tokenCount += estimateTokens(line);
      end++;
    }

    if (chunkLines.length === 0) break;

    const chunkContent = chunkLines.join("\n");

    chunks.push({
      id: randomUUID(),
      fileId,
      path,
      content: chunkContent,
      startLine: start + 1,
      endLine: end,
      tokenEstimate: estimateTokens(chunkContent),
    });

    if (end >= lines.length) break;
    start = Math.max(start + 1, end - overlap);
  }

  return chunks;
}

export function chunkFiles(
  files: Array<{ id: string; path: string; content: string }>,
  options?: ChunkerOptions,
): Chunk[] {
  return files.flatMap((f) => chunkFile(f.id, f.path, f.content, options));
}
