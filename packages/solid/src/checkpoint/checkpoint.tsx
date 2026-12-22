import { createUniqueId, merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { checkpointMessages, type SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/checkpoint";
import { Button } from "../button/button.tsx";
import { useMessages } from "../locale/locale.tsx";

type CheckpointSpecProps = SpecProps<typeof spec>;

export interface CheckpointProps
  extends
    CheckpointSpecProps,
    Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof CheckpointSpecProps | "children"> {
  label: string;
  time?: string | undefined;
  restoreLabel?: string;
  onRestore: () => void;
}

export function Checkpoint(props: CheckpointProps) {
  const { t } = useMessages(checkpointMessages);
  const merged = merge({ disabled: false } as const, props);
  const rest = omit(merged, "disabled", "label", "time", "restoreLabel", "onRestore", "class");
  const labelId = createUniqueId();
  const restoreId = createUniqueId();
  return (
    <div
      {...rest}
      class={["culmen-checkpoint", merged.class]}
      role="group"
      aria-labelledby={labelId}
    >
      <span class="culmen-checkpoint__label" id={labelId}>
        {merged.label}
      </span>
      <Show when={merged.time}>
        <span class="culmen-checkpoint__time">{merged.time}</span>
      </Show>
      <Button
        class="culmen-checkpoint__restore"
        id={restoreId}
        variant="ghost"
        size="sm"
        disabled={merged.disabled}
        aria-labelledby={`${restoreId} ${labelId}`}
        onClick={() => merged.onRestore()}
      >
        {merged.restoreLabel ?? t("checkpoint.restore")}
      </Button>
    </div>
  );
}
