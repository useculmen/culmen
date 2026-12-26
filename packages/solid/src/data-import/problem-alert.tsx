import { createUniqueId, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { Alert } from "../alert/alert.tsx";
import { Button } from "../button/button.tsx";
import { useImport } from "./context.ts";

export function ProblemAlert(props: {
  title: string | undefined;
  onRetry?: (() => void) | undefined;
  children?: JSX.Element;
}) {
  const { t, isDisabled } = useImport();
  const id = createUniqueId();
  return (
    <Alert.Root
      class="culmen-data-import__missing"
      variant="danger"
      role="group"
      aria-labelledby={id}
      tabindex="-1"
    >
      <Alert.Title id={id}>{props.title}</Alert.Title>
      {props.children}
      <Show when={props.onRetry}>
        <Alert.Actions>
          <Button
            class="culmen-data-import__retry"
            size="sm"
            variant="outline"
            disabled={isDisabled()}
            onClick={() => props.onRetry?.()}
          >
            {t("dataImport.retry")}
          </Button>
        </Alert.Actions>
      </Show>
    </Alert.Root>
  );
}
