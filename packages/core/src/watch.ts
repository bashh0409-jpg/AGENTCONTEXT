import chokidar from "chokidar";
import type { AgentContextConfig } from "@agent-context/shared";
import { DEFAULT_IGNORE_PATTERNS } from "@agent-context/shared";

export interface WatchCallbacks {
  onChange: (path: string) => void;
}

export class WatchService {
  private watcher: ReturnType<typeof chokidar.watch> | null = null;
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private config: AgentContextConfig,
    private callbacks: WatchCallbacks,
  ) {}

  start(): () => void {
    const ignored = [
      ...DEFAULT_IGNORE_PATTERNS,
      `${this.config.agentDir}/**`,
    ].map((p) => `**/${p}/**`);

    this.watcher = chokidar.watch(this.config.rootDir, {
      ignored,
      persistent: true,
      ignoreInitial: true,
      awaitWriteFinish: { stabilityThreshold: 500, pollInterval: 100 },
    });

    const schedule = (path: string) => {
      if (this.debounceTimer) clearTimeout(this.debounceTimer);
      this.debounceTimer = setTimeout(() => {
        this.callbacks.onChange(path);
      }, 1500);
    };

    this.watcher.on("add", schedule);
    this.watcher.on("change", schedule);
    this.watcher.on("unlink", schedule);

    return () => this.stop();
  }

  stop(): void {
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    void this.watcher?.close();
    this.watcher = null;
  }
}
