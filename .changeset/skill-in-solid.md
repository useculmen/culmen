---
"@culmen/solid": patch
"@culmen/mcp": patch
---

Ship the `culmen` agent skill inside `@culmen/solid` at `skills/culmen/SKILL.md`, and move it to the same path in `@culmen/mcp`. pnpm, the `skills` installer and TanStack Intent read a package's `skills` folder, so a project that depends on `@culmen/solid` can now link the skill for its coding agent, and it always matches the installed version.
