---
"@culmen/solid": patch
"@culmen/mcp": patch
---

Ship the agent docs inside `@culmen/solid`: `docs/llms.txt` and one `docs/components/<name>.md` per component, generated from the specs when the package is packed, so they always match the installed version and need no network. The README gains a pointer to copy into a project's `AGENTS.md`, and the `culmen` skill now sends an agent without the MCP server to these files.
