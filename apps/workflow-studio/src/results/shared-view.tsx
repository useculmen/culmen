import "@culmen/css/button.css";
import "@culmen/css/card.css";
import "@culmen/css/stack.css";
import { openView, shareView, type SavedView } from "@culmen/core/engines/views";
import { Button } from "@culmen/solid/button";
import { Card } from "@culmen/solid/card";
import { Stack } from "@culmen/solid/stack";
import { createSignal, Show, untrack } from "solid-js";
import type { Run } from "../studio/run.ts";
import { ViewContent } from "./view-content.tsx";

const parse = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

export function SharedView(props: {
  link: string;
  runs: readonly Run[];
  days: number;
  onKeep: (view: SavedView) => void;
  onClose: () => void;
}) {
  const [saved, setSaved] = createSignal(untrack(() => parse(props.link)));
  const view = () => {
    const opened = openView(saved());
    return "view" in opened ? opened.view : undefined;
  };
  return (
    <Card
      role="region"
      aria-label="A view shared with you"
      headingLevel={2}
      title={view()?.title ?? "This link holds no view"}
      description="Someone shared this view. It shows your own runs."
      footer={
        <Stack direction="row" gap="2" wrap>
          <Show when={view()}>
            {(shown) => (
              <Button
                onClick={() => props.onKeep({ ...shareView(shown()), values: shown().values })}
              >
                Keep in the results
              </Button>
            )}
          </Show>
          <Button variant="outline" onClick={() => props.onClose()}>
            Close
          </Button>
        </Stack>
      }
    >
      <ViewContent saved={saved()} runs={props.runs} days={props.days} onChange={setSaved} />
    </Card>
  );
}
