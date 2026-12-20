import { createSignal, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useLocale } from "../locale/locale.tsx";

export interface BranchProps extends Omit<
  JSX.HTMLAttributes<HTMLDivElement>,
  "children" | "onChange"
> {
  value?: number;
  defaultValue?: number;
  total: number;
  onValueChange?: (value: number) => void;
  previousLabel?: string;
  nextLabel?: string;
  status?: string;
}

export function Branch(props: BranchProps) {
  const { t } = useLocale();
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
  const move = (step: number) => {
    const next = value() + step;
    if (next < 1 || next > props.total) return;
    setUncontrolled(next);
    props.onValueChange?.(next);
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
        icon="chevron-left"
        size="sm"
        aria-label={props.previousLabel ?? t("branch.previous")}
        aria-disabled={value() <= 1 ? "true" : undefined}
        onClick={() => move(-1)}
      />
      <span class="culmen-branch__count" aria-hidden="true">
        {value()} / {props.total}
      </span>
      <span class="culmen-branch__status" role="status">
        {props.status ?? t("branch.status", { current: value(), total: props.total })}
      </span>
      <IconButton
        class="culmen-branch__next"
        icon="chevron-right"
        size="sm"
        aria-label={props.nextLabel ?? t("branch.next")}
        aria-disabled={value() >= props.total ? "true" : undefined}
        onClick={() => move(1)}
      />
    </div>
  );
}
