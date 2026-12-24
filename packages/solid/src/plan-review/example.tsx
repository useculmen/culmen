import "@culmen/css/plan-review.css";
import "@culmen/css/text.css";
import type { PlanComment, PlanVersion } from "@culmen/core";
import { createSignal, Show } from "solid-js";
import { Text } from "../text/text.tsx";
import { PlanReview } from "./plan-review.tsx";

const versions: PlanVersion[] = [
  {
    version: 1,
    steps: [
      { id: "add", label: "Add the column" },
      { id: "fill", label: "Fill it in batches" },
    ],
  },
];

export function Example() {
  const [comments, setComments] = createSignal<readonly PlanComment[]>([]);
  const [decision, setDecision] = createSignal<string>();
  return (
    <Show when={!decision()} fallback={<Text>You answered: {decision()}</Text>}>
      <PlanReview
        title="Add a region to every order"
        versions={versions}
        comments={comments()}
        onAdd={(comment) => {
          setComments((all) => [
            ...all,
            { id: crypto.randomUUID(), author: "You", time: "Now", ...comment },
          ]);
        }}
        onAnswer={(answer) => setDecision(answer.decision)}
      />
    </Show>
  );
}
