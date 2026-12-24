import "@culmen/css/reactions.css";
import type { Reaction } from "@culmen/core";
import { createSignal } from "solid-js";
import { Reactions } from "./reactions.tsx";

export function Example() {
  const [reactions, setReactions] = createSignal<readonly Reaction[]>([
    { emoji: "👍", by: ["Ada Reyes", "Ben Ito"] },
  ]);
  return (
    <Reactions
      reactions={reactions()}
      onReact={({ emoji, reacted }) =>
        setReactions((all) =>
          all.some((reaction) => reaction.emoji === emoji)
            ? all.map((reaction) =>
                reaction.emoji === emoji ? { ...reaction, mine: reacted } : reaction,
              )
            : [...all, { emoji, by: [], mine: true }],
        )
      }
    />
  );
}
