import "@culmen/css/tool-call.css";
import { ToolCall } from "./tool-call.tsx";

export function Example() {
  return (
    <ToolCall tool="search_docs" status="done">
      query: streaming markdown
    </ToolCall>
  );
}
