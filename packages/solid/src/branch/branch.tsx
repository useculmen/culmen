import { branchMessages, type ChangeDetails } from "@culmen/core";
import { createSignal, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import { chevronLeftIcon, chevronRightIcon } from "@culmen/icons";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { changeFrom } from "../change.ts";

export interface BranchProps extends Omit<
  JSX.HTMLAttributes<HTMLDivElement>,
  "children" | "onChange"
> {
  value?: number;
  defaultValue?: number;
  total: number;
  onValueChange?: (value: number, details: ChangeDetails) => void;
  previousLabel?: string;
  nextLabel?: string;
  status?: string;
}

export function Branch(props: BranchProps) {
  const { t } = useMessages(branchMessages);
  const rest = omit(
    props,
    "value",
    "defaultValue",
    "total",
    "onValueChange",
    "previousLabel",
    "nextLabel",
    "status",
    "class",
  );
  const [uncontrolled, setUncontrolled] = createSignal(() => props.defaultValue ?? 1);
  const value = () => props.value ?? uncontrolled();
  const move = (step: 1 | -1, event: Event) => {
    const next = value() + step;
    if (next < 1 || next > props.total) return;
    const details = changeFrom(step === 1 ? "next-press" : "previous-press", event);
    props.onValueChange?.(next, details);
    if (!details.canceled) setUncontrolled(next);
  };
  return (
    <div
      aria-label={t("branch.label")}
      {...rest}
      class={["culmen-branch", props.class]}
      role="group"
    >
      <IconButton
        class="culmen-branch__previous"
        icon={chevronLeftIcon}
        size="sm"
        aria-label={props.previousLabel ?? t("branch.previous")}
        aria-disabled={value() <= 1 ? "true" : undefined}
        onClick={(event) => move(-1, event)}
      />
      <span class="culmen-branch__count" aria-hidden="true">
        {value()} / {props.total}
      </span>
      <span class="culmen-branch__status" role="status">
        {props.status ?? t("branch.status", { current: value(), total: props.total })}
      </span>
      <IconButton
        class="culmen-branch__next"
        icon={chevronRightIcon}
        size="sm"
        aria-label={props.nextLabel ?? t("branch.next")}
        aria-disabled={value() >= props.total ? "true" : undefined}
        onClick={(event) => move(1, event)}
      />
    </div>
  );
}
