import "@culmen/css/tool-call.css";
import "@culmen/css/tool-call-group.css";
import { ToolCall } from "../tool-call/tool-call.tsx";
import { ToolCallGroup } from "./tool-call-group.tsx";

const calls = [
  { id: "search", tool: "search_docs", status: "done", detail: "query: streaming markdown" },
  { id: "read", tool: "read_file", status: "done", detail: "path: src/chat.tsx" },
  { id: "test", tool: "run_tests", status: "failed", detail: "2 of 40 failed" },
] as const;

export function Example() {
  return (
    <ToolCallGroup calls={calls} seconds={12}>
      {(call) => (
        <ToolCall tool={call().tool} status={call().status}>
          {call().detail}
        </ToolCall>
      )}
    </ToolCallGroup>
  );
}
