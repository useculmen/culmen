import "@culmen/css/approval-request.css";
import "@culmen/css/text.css";
import { createSignal, Show } from "solid-js";
import { Text } from "../text/text.tsx";
import { ApprovalRequest } from "./approval-request.tsx";

export function Example() {
  const [answer, setAnswer] = createSignal<"approved" | "denied">();
  return (
    <Show when={!answer()} fallback={<Text>The search was {answer()}.</Text>}>
      <ApprovalRequest
        title="Allow search_docs to run?"
        onApprove={() => setAnswer("approved")}
        onDeny={() => setAnswer("denied")}
      >
        Searches the public docs for “streaming markdown”. Reads only.
      </ApprovalRequest>
    </Show>
  );
}
