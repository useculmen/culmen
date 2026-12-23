import { Show, createSignal, flush, merge, omit, onCleanup } from "solid-js";
import { watchHint } from "@culmen/core/controls";
import type { IconSource } from "@culmen/icons";
import { Button, type ButtonProps } from "../button/button.tsx";
import { Icon } from "../icon/icon.tsx";
import type { IconTooltip } from "./icon-tooltip.tsx";

export interface IconButtonProps extends Omit<
  ButtonProps,
  "children" | "aria-label" | "startIcon" | "endIcon"
> {
  icon: IconSource;
  "aria-label": string;
  tooltip?: string | false;
}

export function IconButton(props: IconButtonProps) {
  const merged = merge({ variant: "ghost", size: "md" } as const, props);
  const rest = omit(merged, "icon", "class", "tooltip", "ref");
  const [hint, setHint] = createSignal<{ Tip: typeof IconTooltip; anchor: HTMLElement } | null>(
    null,
  );
  const [open, setOpen] = createSignal(false);
  let wanted = false;
  let loaded = false;
  let unwatch: (() => void) | undefined;
  onCleanup(() => {
    wanted = false;
    unwatch?.();
  });
  const show = (anchor: HTMLElement, shown: boolean) => {
    wanted = shown;
    if (!shown || loaded) {
      setOpen(shown);
      return;
    }
    void import("./icon-tooltip.tsx").then(({ IconTooltip: Tip }) => {
      if (!wanted) return;
      loaded = true;
      setHint({ Tip, anchor });
      flush();
      setOpen(true);
    });
  };
  return (
    <>
      <Button
        {...rest}
        ref={[
          merged.ref,
          (anchor) => {
            unwatch = watchHint(anchor, (shown) => show(anchor, shown));
          },
        ]}
        class={["culmen-icon-button", merged.class]}
      >
        <Icon icon={merged.icon} size={merged.size} decorative />
      </Button>
      <Show when={merged.tooltip !== false && hint()}>
        {(ready) => {
          const { Tip, anchor } = ready();
          return (
            <Tip
              anchor={anchor}
              open={open()}
              onClose={() => setOpen(false)}
              text={merged.tooltip || merged["aria-label"]}
            />
          );
        }}
      </Show>
    </>
  );
}
