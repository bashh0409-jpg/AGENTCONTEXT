import { definePlugin } from "@agent-context/shared";

export const expressPlugin = definePlugin({
  name: "express-plugin",
  version: "0.1.0",
  frameworks: ["express"],
  async summarize() {
    return "Express.js REST API — scan route handlers for endpoint map.";
  },
});
