import { createContextEngine, findRelevantFiles } from "agent-context";

async function main() {
  const engine = createContextEngine({ rootDir: process.cwd() });
  console.log("AgentContext Playground\n");

  const scan = await engine.scan();
  console.log("Framework:", scan.framework);
  console.log("Files:", scan.fileCount);

  const summary = await engine.summarize();
  console.log("\n--- Summary ---\n");
  console.log(summary);

  const results = await findRelevantFiles(engine, "authentication", 3);
  console.log("\n--- Query: authentication ---\n");
  for (const r of results) {
    console.log(`${r.path} (${(r.score * 100).toFixed(1)}%)`);
  }

  engine.close();
}

main().catch(console.error);
