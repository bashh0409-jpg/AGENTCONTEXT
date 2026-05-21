import { readFileSync, statSync } from "node:fs";
import { extname } from "node:path";
import fg from "fast-glob";
import {
  DEFAULT_IGNORE_PATTERNS,
  SCANNABLE_EXTENSIONS,
  hashContent,
  normalizePath,
  matchesIgnore,
  type ScanResult,
  type Framework,
} from "@agent-context/shared";
import { detectFramework } from "./framework-detector.js";
import { parseTypeScript, buildImportEdges } from "./ast-parser.js";

export interface WalkedFile {
  path: string;
  relativePath: string;
  content: string;
  hash: string;
  size: number;
  language: string;
}

export interface ScannerOptions {
  rootDir: string;
  ignorePatterns?: string[];
  maxFileSize?: number;
}

export class CodebaseScanner {
  private rootDir: string;
  private ignorePatterns: string[];
  private maxFileSize: number;

  constructor(options: ScannerOptions) {
    this.rootDir = options.rootDir;
    this.ignorePatterns = options.ignorePatterns ?? DEFAULT_IGNORE_PATTERNS;
    this.maxFileSize = options.maxFileSize ?? 512_000;
  }

  async walk(): Promise<WalkedFile[]> {
    const patterns = ["**/*"];
    const entries = await fg(patterns, {
      cwd: this.rootDir,
      absolute: true,
      dot: false,
      onlyFiles: true,
      suppressErrors: true,
    });

    const files: WalkedFile[] = [];

    for (const absPath of entries) {
      const rel = normalizePath(this.rootDir, absPath);
      if (matchesIgnore(rel, this.ignorePatterns)) continue;

      const ext = extname(absPath).toLowerCase();
      if (!SCANNABLE_EXTENSIONS.has(ext)) continue;

      try {
        const stat = statSync(absPath);
        if (stat.size > this.maxFileSize) continue;

        const content = readFileSync(absPath, "utf-8");
        files.push({
          path: absPath,
          relativePath: rel,
          content,
          hash: hashContent(content),
          size: stat.size,
          language: ext.slice(1),
        });
      } catch {
        /* skip unreadable files */
      }
    }

    return files;
  }

  async scan(): Promise<ScanResult> {
    const files = await this.walk();
    const framework = detectFramework(this.rootDir);

    const routes: ScanResult["routes"] = [];
    const apis: ScanResult["apis"] = [];
    const components: string[] = [];
    const hooks: string[] = [];
    const middleware: string[] = [];
    const envVars = new Set<string>();
    const dependencies = new Set<string>();
    for (const file of files) {
      const ext = extname(file.relativePath).toLowerCase();
      if (![".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"].includes(ext)) continue;

      const extraction = parseTypeScript(file.content, file.relativePath);
      routes.push(...extraction.routes);
      apis.push(...extraction.apis);
      components.push(...extraction.components.map((c) => `${file.relativePath}:${c}`));
      hooks.push(...extraction.hooks.map((h) => `${file.relativePath}:${h}`));
      if (extraction.middleware.length) middleware.push(file.relativePath);
      extraction.envVars.forEach((v) => envVars.add(v));
      extraction.imports.forEach((i) => dependencies.add(i));
    }

    const models = await this.detectModels(files, framework);
    const authSystems = this.detectAuth(files);
    const stateManagement = this.detectStateManagement(files);

    return {
      framework,
      routes,
      apis,
      models,
      dependencies: [...dependencies],
      components,
      hooks,
      middleware,
      envVars: [...envVars],
      authSystems,
      stateManagement,
      providers: [],
      scannedAt: new Date().toISOString(),
      fileCount: files.length,
    };
  }

  private async detectModels(
    files: WalkedFile[],
    framework: Framework,
  ): Promise<ScanResult["models"]> {
    const models: ScanResult["models"] = [];

    for (const file of files) {
      if (
        file.relativePath.includes("schema.prisma") ||
        file.content.includes("model ")
      ) {
        const modelRegex = /model\s+(\w+)\s*\{/g;
        let m: RegExpExecArray | null;
        while ((m = modelRegex.exec(file.content)) !== null) {
          models.push({
            name: m[1]!,
            file: file.relativePath,
            orm: "prisma",
          });
        }
      }

      if (framework === "django" && file.relativePath.endsWith("models.py")) {
        const classRegex = /class\s+(\w+)\s*\(/g;
        let m: RegExpExecArray | null;
        while ((m = classRegex.exec(file.content)) !== null) {
          if (!m[1]!.startsWith("Meta")) {
            models.push({ name: m[1]!, file: file.relativePath, orm: "django" });
          }
        }
      }
    }

    return models;
  }

  private detectAuth(files: WalkedFile[]): string[] {
    const auth = new Set<string>();
    const patterns: [RegExp, string][] = [
      [/clerk/i, "Clerk"],
      [/next-auth|NextAuth/i, "NextAuth"],
      [/auth0/i, "Auth0"],
      [/supabase.*auth/i, "Supabase Auth"],
      [/firebase.*auth/i, "Firebase Auth"],
      [/passport/i, "Passport.js"],
      [/lucia/i, "Lucia"],
      [/@auth\//i, "Auth.js"],
    ];

    for (const file of files) {
      for (const [regex, name] of patterns) {
        if (regex.test(file.content) || regex.test(file.relativePath)) {
          auth.add(name);
        }
      }
    }
    return [...auth];
  }

  private detectStateManagement(files: WalkedFile[]): string[] {
    const state = new Set<string>();
    const patterns: [RegExp, string][] = [
      [/zustand/i, "Zustand"],
      [/jotai/i, "Jotai"],
      [/redux/i, "Redux"],
      [/mobx/i, "MobX"],
      [/recoil/i, "Recoil"],
      [/@tanstack\/react-query/i, "TanStack Query"],
    ];

    for (const file of files) {
      for (const [regex, name] of patterns) {
        if (regex.test(file.content)) state.add(name);
      }
    }
    return [...state];
  }

  getEdgesFromScan(files: WalkedFile[]): ReturnType<typeof buildImportEdges> {
    const edges: ReturnType<typeof buildImportEdges> = [];
    for (const file of files) {
      const ext = extname(file.relativePath).toLowerCase();
      if (![".ts", ".tsx", ".js", ".jsx"].includes(ext)) continue;
      const extraction = parseTypeScript(file.content, file.relativePath);
      edges.push(...buildImportEdges(file.relativePath, extraction.imports));
    }
    return edges;
  }
}
