import { definePlugin } from "agent-context";

export default definePlugin({
  name: "acme-nextjs",
  frameworks: ["nextjs"],
  async scan(ctx) {
    // Add company-specific route or model extraction
    return { routes: [], apis: [] };
  },
  async summarize(ctx) {
    return `Acme Corp Next.js app at ${ctx.rootDir}`;
  },
});
