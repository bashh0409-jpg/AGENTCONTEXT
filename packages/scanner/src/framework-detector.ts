import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import type { Framework } from "@agent-context/shared";

export function detectFramework(rootDir: string): Framework {
  const pkgPath = join(rootDir, "package.json");
  let deps: Record<string, string> = {};

  if (existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(readFileSync(pkgPath, "utf-8")) as {
        dependencies?: Record<string, string>;
        devDependencies?: Record<string, string>;
      };
      deps = { ...pkg.dependencies, ...pkg.devDependencies };
    } catch {
      /* ignore parse errors */
    }
  }

  if (existsSync(join(rootDir, "next.config.js")) ||
      existsSync(join(rootDir, "next.config.mjs")) ||
      existsSync(join(rootDir, "next.config.ts")) ||
      deps["next"]) {
    return "nextjs";
  }
  if (deps["@nestjs/core"] || existsSync(join(rootDir, "nest-cli.json"))) {
    return "nestjs";
  }
  if (deps["express"]) {
    return "express";
  }
  if (deps["vite"] || existsSync(join(rootDir, "vite.config.ts"))) {
    return "vite";
  }
  if (deps["react"] || deps["react-dom"]) {
    return "react";
  }

  if (existsSync(join(rootDir, "artisan")) ||
      existsSync(join(rootDir, "composer.json"))) {
    try {
      const composer = readFileSync(join(rootDir, "composer.json"), "utf-8");
      if (composer.includes("laravel/framework")) return "laravel";
    } catch { /* ignore */ }
  }

  if (existsSync(join(rootDir, "manage.py")) ||
      existsSync(join(rootDir, "requirements.txt")) ||
      existsSync(join(rootDir, "pyproject.toml"))) {
    return "django";
  }

  return "unknown";
}
