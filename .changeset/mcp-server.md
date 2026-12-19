---
"@culmen/mcp": minor
---

Add `@culmen/mcp`, an MCP server for coding agents, run with `npx @culmen/mcp`. It searches components with up to 8 queries at once, returns a component's outline and then only the sections asked for, compares similar components, checks a planned component tree and its prop values against the specs, and lists design tokens. It also serves the docs index and the Culmen agent skill. The same build writes `llms.txt`, `llms-full.txt` and one Markdown page per component from the specs.
