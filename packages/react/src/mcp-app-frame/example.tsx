"use client";

import "@culmen/css/mcp-app-frame.css";
import { McpAppFrame } from "./index.ts";

export function Example() {
  return (
    <McpAppFrame
      label="Forecast"
      host={{ name: "Acme", version: "1.0.0" }}
      html="<!doctype html><title>Forecast</title><p>Light rain in Lisbon</p>"
      onToolCall={({ name }) => ({ content: [{ type: "text", text: `Ran ${name}` }] })}
    />
  );
}
