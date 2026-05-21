# Plugin system

Plugins extend scanning and summarization without modifying core.

## Define a plugin

```ts
import { definePlugin } from "agent-context";

export default definePlugin({
  name: "billing-plugin",
  version: "1.0.0",
  frameworks: ["nextjs"],
  async scan(ctx) {
    // ctx.rootDir — project root
    return {
      apis: [{ path: "/api/stripe/webhook", method: "POST", file: "app/api/stripe/webhook/route.ts" }],
    };
  },
  async summarize(ctx, scan) {
    return `Billing domain with ${scan.models.length} models`;
  },
  async onFileChange(ctx, path) {
    // Optional incremental hook
  },
});
```

## Register

```ts
import myPlugin from "./plugins/billing.js";

const engine = createContextEngine();
engine.registerPlugin(myPlugin);
await engine.scan();
```

## Built-in framework plugins

| Plugin | Framework |
|--------|-----------|
| `nextjs-plugin` | Next.js App Router routes |
| `express-plugin` | Express |

Import from `@agent-context/frameworks`:

```ts
import { nextjsPlugin } from "@agent-context/frameworks";
engine.registerPlugin(nextjsPlugin);
```

## Plugin contract

```ts
interface AgentContextPlugin {
  name: string;
  version?: string;
  frameworks?: string[];
  scan?(ctx: { rootDir: string }): Promise<Partial<ScanResult>>;
  summarize?(ctx, scan: ScanResult): Promise<string>;
  onFileChange?(ctx, path: string): Promise<void>;
}
```

Scan results are **merged** into the base scanner output (routes, APIs, models, dependencies).

## Publishing plugins

Publish npm packages that export `definePlugin()` defaults. Consumers register them in CI or via `agent-context init` hooks (future: config file `agent-context.config.ts`).
