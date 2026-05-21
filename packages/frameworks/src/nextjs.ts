import { definePlugin } from "@agent-context/shared";
import { existsSync } from "node:fs";
import { join } from "node:path";

export const nextjsPlugin = definePlugin({
  name: "nextjs-plugin",
  version: "0.1.0",
  frameworks: ["nextjs"],
  async scan(ctx) {
    const routes: Array<{ path: string; file: string; type: "page" | "api" }> = [];
    const appDir = join(ctx.rootDir, "app");
    if (!existsSync(appDir)) return { routes: [] };

    const { glob } = await import("fast-glob");
    const pages = await glob("**/page.{tsx,ts,jsx,js}", {
      cwd: appDir,
      absolute: false,
    });
    const apiRoutes = await glob("**/route.{tsx,ts,jsx,js}", {
      cwd: appDir,
      absolute: false,
    });

    for (const page of pages) {
      const segment = page.replace(/\/page\.(tsx|ts|jsx|js)$/, "");
      routes.push({
        path: segment ? `/${segment}` : "/",
        file: `app/${page}`,
        type: "page",
      });
    }

    for (const route of apiRoutes) {
      const segment = route.replace(/\/route\.(tsx|ts|jsx|js)$/, "");
      routes.push({
        path: segment ? `/api/${segment}` : "/api",
        file: `app/${route}`,
        type: "api",
      });
    }

    return {
      routes: routes.filter((r) => r.type === "page").map((r) => ({
        path: r.path,
        file: r.file,
        type: "page" as const,
      })),
      apis: routes
        .filter((r) => r.type === "api")
        .map((r) => ({
          path: r.path,
          method: "GET",
          file: r.file,
        })),
    };
  },
  async summarize(ctx) {
    let router = "App Router";
    if (existsSync(join(ctx.rootDir, "pages"))) {
      router = "Pages Router (legacy detected)";
    }
    return `Next.js project using ${router}. Root: ${ctx.rootDir}`;
  },
});
