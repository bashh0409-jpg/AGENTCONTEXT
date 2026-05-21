import initSqlJs, { type Database } from "sql.js";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import type { Chunk, DependencyEdge, QueryResult } from "@agent-context/shared";
import { cosineSimilarity } from "@agent-context/shared";
import { MIGRATIONS } from "./migrations.js";

function vectorToBlob(vector: number[]): Uint8Array {
  const buffer = new ArrayBuffer(vector.length * 4);
  const view = new DataView(buffer);
  for (let i = 0; i < vector.length; i++) {
    view.setFloat32(i * 4, vector[i]!, true);
  }
  return new Uint8Array(buffer);
}

function blobToVector(blob: Uint8Array, dimension: number): number[] {
  const view = new DataView(blob.buffer, blob.byteOffset, blob.byteLength);
  const vector: number[] = [];
  for (let i = 0; i < dimension; i++) {
    vector.push(view.getFloat32(i * 4, true));
  }
  return vector;
}

export interface FileRecord {
  id: string;
  path: string;
  hash: string;
  size: number;
  language?: string;
  summary?: string;
}

export class VectorStoreRepository {
  private db!: Database;
  private dbPath: string;
  private initialized = false;

  constructor(dbPath: string) {
    this.dbPath = dbPath;
  }

  private async ensureInit(): Promise<void> {
    if (this.initialized) return;
    mkdirSync(dirname(this.dbPath), { recursive: true });

    const SQL = await initSqlJs();
    if (existsSync(this.dbPath)) {
      const fileBuffer = readFileSync(this.dbPath);
      this.db = new SQL.Database(fileBuffer);
    } else {
      this.db = new SQL.Database();
    }

    this.runMigrations();
    this.initialized = true;
  }

  private persist(): void {
    const data = this.db.export();
    writeFileSync(this.dbPath, Buffer.from(data));
  }

  private runMigrations(): void {
    this.db.run(`
      CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY);
    `);
    const result = this.db.exec("SELECT MAX(version) as v FROM schema_migrations");
    const currentVersion = (result[0]?.values[0]?.[0] as number | null) ?? 0;

    for (const migration of MIGRATIONS) {
      if (migration.version > currentVersion) {
        this.db.exec(migration.sql);
        this.db.run("INSERT INTO schema_migrations (version) VALUES (?)", [
          migration.version,
        ]);
      }
    }
    this.persist();
  }

  private run(sql: string, params: (string | number | Uint8Array | null)[] = []): void {
    this.db.run(sql, params);
    this.persist();
  }

  async createScan(id: string): Promise<void> {
    await this.ensureInit();
    this.run(
      `INSERT INTO scans (id, started_at, status) VALUES (?, datetime('now'), 'running')`,
      [id],
    );
  }

  async completeScan(id: string, framework: string, fileCount: number): Promise<void> {
    await this.ensureInit();
    this.run(
      `UPDATE scans SET completed_at = datetime('now'), framework = ?, file_count = ?, status = 'completed' WHERE id = ?`,
      [framework, fileCount, id],
    );
  }

  async upsertFile(record: FileRecord & { scannedAt: string }): Promise<void> {
    await this.ensureInit();
    this.run(
      `INSERT INTO files (id, path, hash, size, language, scanned_at, summary)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(path) DO UPDATE SET
         hash = excluded.hash,
         size = excluded.size,
         language = excluded.language,
         scanned_at = excluded.scanned_at,
         summary = excluded.summary`,
      [
        record.id,
        record.path,
        record.hash,
        record.size,
        record.language ?? null,
        record.scannedAt,
        record.summary ?? null,
      ],
    );
  }

  async getFileByPath(path: string): Promise<FileRecord | undefined> {
    await this.ensureInit();
    const stmt = this.db.prepare(
      `SELECT id, path, hash, size, language, summary FROM files WHERE path = ?`,
    );
    stmt.bind([path]);
    if (stmt.step()) {
      const row = stmt.getAsObject() as unknown as FileRecord;
      stmt.free();
      return row;
    }
    stmt.free();
    return undefined;
  }

  async deleteChunksForFile(fileId: string): Promise<void> {
    await this.ensureInit();
    this.run(`DELETE FROM chunks WHERE file_id = ?`, [fileId]);
  }

  async insertChunk(chunk: Chunk): Promise<void> {
    await this.ensureInit();
    this.run(
      `INSERT INTO chunks (id, file_id, path, content, start_line, end_line, token_estimate, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))`,
      [
        chunk.id,
        chunk.fileId,
        chunk.path,
        chunk.content,
        chunk.startLine,
        chunk.endLine,
        chunk.tokenEstimate,
      ],
    );
  }

  async insertEmbedding(
    id: string,
    chunkId: string,
    vector: number[],
    provider: string,
  ): Promise<void> {
    await this.ensureInit();
    this.run(
      `INSERT INTO embeddings (id, chunk_id, vector, provider, dimension, created_at)
       VALUES (?, ?, ?, ?, ?, datetime('now'))`,
      [id, chunkId, vectorToBlob(vector), provider, vector.length],
    );
  }

  async upsertSummary(id: string, type: string, content: string, tokens: number): Promise<void> {
    await this.ensureInit();
    this.run(
      `INSERT INTO summaries (id, type, content, token_estimate, created_at, updated_at)
       VALUES (?, ?, ?, ?, datetime('now'), datetime('now'))
       ON CONFLICT(id) DO UPDATE SET
         content = excluded.content,
         token_estimate = excluded.token_estimate,
         updated_at = datetime('now')`,
      [id, type, content, tokens],
    );
  }

  async getSummary(type: string): Promise<string | undefined> {
    await this.ensureInit();
    const stmt = this.db.prepare(
      `SELECT content FROM summaries WHERE type = ? ORDER BY updated_at DESC LIMIT 1`,
    );
    stmt.bind([type]);
    if (stmt.step()) {
      const row = stmt.getAsObject() as unknown as { content: string };
      stmt.free();
      return row.content;
    }
    stmt.free();
    return undefined;
  }

  async insertDependencies(scanId: string, edges: DependencyEdge[]): Promise<void> {
    await this.ensureInit();
    for (const edge of edges) {
      const id = `${edge.from}->${edge.to}:${edge.kind}`;
      this.run(
        `INSERT OR IGNORE INTO dependencies (id, scan_id, from_id, to_id, kind, metadata)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [id, scanId, edge.from, edge.to, edge.kind, null],
      );
    }
  }

  async getDependencies(scanId?: string): Promise<DependencyEdge[]> {
    await this.ensureInit();
    const sql = scanId
      ? `SELECT from_id, to_id, kind FROM dependencies WHERE scan_id = ?`
      : `SELECT from_id, to_id, kind FROM dependencies`;
    const stmt = this.db.prepare(sql);
    if (scanId) stmt.bind([scanId]);

    const edges: DependencyEdge[] = [];
    while (stmt.step()) {
      const row = stmt.getAsObject() as unknown as { from_id: string; to_id: string; kind: string };
      edges.push({ from: row.from_id, to: row.to_id, kind: row.kind as DependencyEdge["kind"] });
    }
    stmt.free();
    return edges;
  }

  async searchSimilar(
    queryVector: number[],
    limit = 10,
    minScore = 0.1,
  ): Promise<QueryResult[]> {
    await this.ensureInit();
    const stmt = this.db.prepare(
      `SELECT e.vector, e.dimension, c.path, c.content, c.start_line, c.end_line, f.summary
       FROM embeddings e
       JOIN chunks c ON c.id = e.chunk_id
       JOIN files f ON f.id = c.file_id`,
    );

    const scored: QueryResult[] = [];
    while (stmt.step()) {
      const row = stmt.getAsObject() as unknown as {
        vector: Uint8Array;
        dimension: number;
        path: string;
        content: string;
        start_line: number;
        end_line: number;
        summary: string | null;
      };
      const vector = blobToVector(row.vector, row.dimension);
      const score = cosineSimilarity(queryVector, vector);
      if (score >= minScore) {
        scored.push({
          path: row.path,
          summary: row.summary ?? undefined,
          content: row.content,
          score,
          startLine: row.start_line,
          endLine: row.end_line,
        });
      }
    }
    stmt.free();

    return scored.sort((a, b) => b.score - a.score).slice(0, limit);
  }

  async getFileCount(): Promise<number> {
    await this.ensureInit();
    const result = this.db.exec(`SELECT COUNT(*) as count FROM files`);
    return (result[0]?.values[0]?.[0] as number) ?? 0;
  }

  async getChunkCount(): Promise<number> {
    await this.ensureInit();
    const result = this.db.exec(`SELECT COUNT(*) as count FROM chunks`);
    return (result[0]?.values[0]?.[0] as number) ?? 0;
  }

  close(): void {
    if (this.initialized) {
      this.persist();
      this.db.close();
    }
  }
}
