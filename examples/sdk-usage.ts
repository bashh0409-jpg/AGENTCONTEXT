/**
 * AgentContext SDK example
 * Run from repo root after build: pnpm exec tsx examples/sdk-usage.ts
 */
import { createContextEngine, definePlugin } from "agent-context";

const customPlugin = definePlugin({
  name: "my-plugin",
  async scan(ctx) {
    return {
      dependencies: ["my-internal-lib"],
    };
  },
});

async function main() {
  const engine = createContextEngine({ rootDir: process.cwd() });
  engine.registerPlugin(customPlugin);

  await engine.scan();

  const answer = await engine.query("How does authentication work?");
  console.log("Top matches:");
  for (const hit of answer) {
    console.log(`  ${hit.path} — score ${hit.score.toFixed(3)}`);
  }

  const summary = await engine.summarize();
  console.log("\nCompressed context:\n", summary);

  engine.close();
}

main();
