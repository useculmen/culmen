#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { loadCatalog } from "./catalog.ts";
import { createServer } from "./server.ts";
import { loadTokens } from "./tokens.ts";

const [catalog, tokens, manifest] = await Promise.all([
  loadCatalog(),
  loadTokens(),
  readFile(new URL("../package.json", import.meta.url), "utf8"),
]);
const { version } = JSON.parse(manifest) as { version: string };

serveStdio(() => createServer(catalog, tokens, version));
