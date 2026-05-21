import { createHash } from "node:crypto";
import { EMBEDDING_DIMENSION } from "@agent-context/shared";

export interface EmbeddingProvider {
  readonly name: string;
  readonly dimension: number;
  embed(text: string): Promise<number[]>;
  embedBatch(texts: string[]): Promise<number[][]>;
}

/**
 * Deterministic local embedding using feature hashing.
 * Works offline without API keys; suitable for local-first semantic search.
 */
export class LocalEmbeddingProvider implements EmbeddingProvider {
  readonly name = "local";
  readonly dimension = EMBEDDING_DIMENSION;

  async embed(text: string): Promise<number[]> {
    return this.hashEmbed(text);
  }

  async embedBatch(texts: string[]): Promise<number[][]> {
    return texts.map((t) => this.hashEmbed(t));
  }

  private hashEmbed(text: string): number[] {
    const vector = new Float32Array(this.dimension);
    const tokens = text
      .toLowerCase()
      .replace(/[^\w\s]/g, " ")
      .split(/\s+/)
      .filter(Boolean);

    for (const token of tokens) {
      const hash = createHash("sha256").update(token).digest();
      for (let i = 0; i < 4; i++) {
        const idx = hash.readUInt32BE(i * 4) % this.dimension;
        const sign = hash[i]! & 1 ? 1 : -1;
        vector[idx]! += sign * (1 + Math.log1p(token.length));
      }
    }

    const norm = Math.sqrt(vector.reduce((s, v) => s + v * v, 0)) || 1;
    return Array.from(vector, (v) => v / norm);
  }
}

export class OpenAIEmbeddingProvider implements EmbeddingProvider {
  readonly name = "openai";
  readonly dimension = 1536;
  private apiKey: string;
  private model: string;

  constructor(apiKey: string, model = "text-embedding-3-small") {
    this.apiKey = apiKey;
    this.model = model;
  }

  async embed(text: string): Promise<number[]> {
    const [result] = await this.embedBatch([text]);
    return result!;
  }

  async embedBatch(texts: string[]): Promise<number[][]> {
    const response = await fetch("https://api.openai.com/v1/embeddings", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ model: this.model, input: texts }),
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`OpenAI embedding failed: ${response.status} ${err}`);
    }

    const data = (await response.json()) as {
      data: Array<{ embedding: number[]; index: number }>;
    };
    return data.data
      .sort((a, b) => a.index - b.index)
      .map((d) => d.embedding);
  }
}

export function createEmbeddingProvider(
  type: "local" | "openai" = "local",
  apiKey?: string,
): EmbeddingProvider {
  if (type === "openai") {
    if (!apiKey) throw new Error("OpenAI API key required for openai embedding provider");
    return new OpenAIEmbeddingProvider(apiKey);
  }
  return new LocalEmbeddingProvider();
}
