import "@culmen/css/tool-call.css";
import "@culmen/css/tool-call-group.css";
import { ToolCall } from "../tool-call/tool-call.tsx";
import { ToolCallGroup } from "./tool-call-group.tsx";

const calls = [
  { id: "search", tool: "search_docs", status: "done", description: "query: streaming markdown" },
  { id: "read", tool: "read_file", status: "done", description: "path: src/chat.tsx" },
  { id: "test", tool: "run_tests", status: "failed", description: "2 of 40 failed" },
] as const;

export function Example() {
  return (
    <ToolCallGroup calls={calls} duration={12}>
      {(call) => (
        <ToolCall tool={call().tool} status={call().status}>
          {call().description}
        </ToolCall>
      )}
    </ToolCallGroup>
  );
}
