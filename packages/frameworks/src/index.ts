import type { AgentContextPlugin } from "@agent-context/shared";
import { nextjsPlugin } from "./nextjs.js";
import { expressPlugin } from "./express.js";

export { nextjsPlugin, expressPlugin };

export const builtInPlugins: AgentContextPlugin[] = [
  nextjsPlugin,
  expressPlugin,
];

export function getPluginsForFramework(framework: string): AgentContextPlugin[] {
  return builtInPlugins.filter(
    (p) => !p.frameworks?.length || p.frameworks.includes(framework),
  );
}
