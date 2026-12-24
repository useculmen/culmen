import "@culmen/css/alert.css";
import "@culmen/css/button.css";
import { Alert } from "@culmen/solid/alert";
import { Button } from "@culmen/solid/button";
import { Show, useContext } from "solid-js";
import { StudioContext } from "../studio/studio.ts";

export function LoadProblem(props: { onRetry: () => void }) {
  const studio = useContext(StudioContext);
  return (
    <div role="alert">
      <Show when={studio.history() === "failed"}>
        <Alert
          variant="danger"
          title="The earlier runs did not load"
          description="Check your connection, then try again."
          actions={
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                studio.load();
                props.onRetry();
              }}
            >
              Try again
            </Button>
          }
        />
      </Show>
    </div>
  );
}
