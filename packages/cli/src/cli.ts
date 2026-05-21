import { Command } from "commander";
import pc from "picocolors";
import ora from "ora";
import { createContextEngine, initAgentDirectory, resolveConfig } from "agent-context";
import { injectContext, adapters } from "@agent-context/agent-adapters";

const program = new Command();

program
  .name("agent-context")
  .description("Universal AI project context engine")
  .version("0.1.0");

program
  .command("init")
  .description("Initialize AgentContext in the current project")
  .option("-a, --agent <name>", "Configure adapter (cursor, continue, claude-code, cline, windsurf)")
  .action(async (opts: { agent?: string }) => {
    const config = resolveConfig();
    const spinner = ora("Initializing AgentContext").start();
    try {
      initAgentDirectory(config.agentDir);
      const engine = createContextEngine({ rootDir: config.rootDir });
      await engine.scan();
      const summary = await engine.summarize();
      spinner.succeed("AgentContext initialized");

      console.log(pc.dim("\nCreated:"));
      console.log(`  ${pc.cyan(".agent/")} — project memory & rules`);
      console.log(`  ${pc.cyan(".agent/cache/")} — local SQLite index`);

      if (opts.agent) {
        await injectContext(engine, opts.agent, config.rootDir);
        console.log(pc.green(`\n✓ Configured ${opts.agent} adapter`));
      }

      console.log(pc.dim("\nCompressed context preview:\n"));
      console.log(summary.slice(0, 600) + (summary.length > 600 ? "…" : ""));
      console.log(pc.dim("\nNext: agent-context query \"how auth works\""));
      engine.close();
    } catch (err) {
      spinner.fail("Initialization failed");
      console.error(pc.red(err instanceof Error ? err.message : String(err)));
      process.exit(1);
    }
  });

program
  .command("scan")
  .description("Scan codebase and build index")
  .action(async () => {
    const engine = createContextEngine();
    const spinner = ora("Scanning codebase").start();
    try {
      const result = await engine.scan();
      spinner.succeed(
        `Scanned ${result.fileCount} files (${result.framework}) — ${result.routes.length} routes, ${result.apis.length} APIs`,
      );
      engine.close();
    } catch (err) {
      spinner.fail("Scan failed");
      console.error(pc.red(err instanceof Error ? err.message : String(err)));
      process.exit(1);
    }
  });

program
  .command("summarize")
  .description("Output compressed project intelligence")
  .action(async () => {
    const engine = createContextEngine();
    const spinner = ora("Generating summary").start();
    try {
      const summary = await engine.summarize();
      spinner.stop();
      console.log(summary);
      engine.close();
    } catch (err) {
      spinner.fail("Summarize failed");
      process.exit(1);
    }
  });

program
  .command("query")
  .description("Semantic search over the codebase")
  .argument("<question>", "Natural language query")
  .option("-n, --limit <number>", "Max results", "8")
  .action(async (question: string, opts: { limit: string }) => {
    const engine = createContextEngine();
    const spinner = ora(`Searching: ${question}`).start();
    try {
      const results = await engine.query(question, parseInt(opts.limit, 10));
      spinner.stop();

      if (results.length === 0) {
        console.log(pc.yellow("No results. Run agent-context scan first."));
        return;
      }

      for (const r of results) {
        console.log(
          pc.bold(`${r.path}`) +
            pc.dim(`:${r.startLine}-${r.endLine}`) +
            ` ${pc.green(`(${(r.score * 100).toFixed(1)}%)`)}`,
        );
        if (r.summary) console.log(pc.dim(r.summary));
        const preview = r.content.split("\n").slice(0, 4).join("\n");
        console.log(pc.dim(preview));
        console.log();
      }
      engine.close();
    } catch (err) {
      spinner.fail("Query failed");
      process.exit(1);
    }
  });

program
  .command("watch")
  .description("Watch filesystem and re-index on changes")
  .action(async () => {
    const engine = createContextEngine();
    console.log(pc.cyan("Watching for changes… (Ctrl+C to stop)"));
    const stop = await engine.watch();
    process.on("SIGINT", () => {
      stop();
      engine.close();
      process.exit(0);
    });
  });

program
  .command("doctor")
  .description("Diagnose AgentContext setup")
  .action(async () => {
    const engine = createContextEngine();
    const result = await engine.doctor();
    if (result.ok) {
      console.log(pc.green("✓ AgentContext is healthy"));
    } else {
      console.log(pc.yellow("Issues found:"));
      for (const issue of result.issues) {
        console.log(`  ${pc.red("•")} ${issue}`);
      }
    }
    engine.close();
  });

program
  .command("sync")
  .description("Sync context to AI agent adapters")
  .option("-a, --agent <name>", "Target agent", "cursor")
  .option("--all", "Sync all supported adapters")
  .action(async (opts: { agent: string; all?: boolean }) => {
    const config = resolveConfig();
    const engine = createContextEngine();
    const spinner = ora("Syncing context").start();
    try {
      await engine.summarize();
      const targets = opts.all ? Object.keys(adapters) : [opts.agent];
      for (const agent of targets) {
        await injectContext(engine, agent, config.rootDir);
      }
      spinner.succeed(`Synced to: ${targets.join(", ")}`);
      engine.close();
    } catch (err) {
      spinner.fail("Sync failed");
      console.error(pc.red(err instanceof Error ? err.message : String(err)));
      process.exit(1);
    }
  });

program.parse();
