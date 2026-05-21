import { randomUUID } from "node:crypto";
import type { Chunk } from "@agent-context/shared";
import type { VectorStoreRepository } from "@agent-context/vector-store";
import { chunkFile } from "./chunker.js";
import type { EmbeddingProvider } from "./providers.js";

const BATCH_SIZE = 32;

export interface IndexFileInput {
  id: string;
  path: string;
  content: string;
  hash: string;
  size: number;
  language?: string;
}

export class EmbeddingsPipeline {
  constructor(
    private store: VectorStoreRepository,
    private provider: EmbeddingProvider,
  ) {}

  async indexFile(input: IndexFileInput): Promise<number> {
    const existing = await this.store.getFileByPath(input.path);
    if (existing?.hash === input.hash) {
      return 0;
    }

    const scannedAt = new Date().toISOString();
    await this.store.upsertFile({
      id: input.id,
      path: input.path,
      hash: input.hash,
      size: input.size,
      language: input.language,
      scannedAt,
    });

    if (existing) {
      await this.store.deleteChunksForFile(existing.id);
    }

    const chunks = chunkFile(input.id, input.path, input.content);
    if (chunks.length === 0) return 0;

    for (let i = 0; i < chunks.length; i += BATCH_SIZE) {
      const batch = chunks.slice(i, i + BATCH_SIZE);
      await this.indexChunkBatch(batch);
    }

    return chunks.length;
  }

  private async indexChunkBatch(chunks: Chunk[]): Promise<void> {
    for (const chunk of chunks) {
      await this.store.insertChunk(chunk);
    }

    const vectors = await this.provider.embedBatch(
      chunks.map((c) => c.content),
    );

    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i]!;
      const vector = vectors[i]!;
      await this.store.insertEmbedding(
        randomUUID(),
        chunk.id,
        vector,
        this.provider.name,
      );
    }
  }

  async indexFiles(files: IndexFileInput[]): Promise<{ indexed: number; chunks: number }> {
    let totalChunks = 0;
    let indexed = 0;

    for (const file of files) {
      const count = await this.indexFile(file);
      if (count > 0) indexed++;
      totalChunks += count;
    }

    return { indexed, chunks: totalChunks };
  }
}
