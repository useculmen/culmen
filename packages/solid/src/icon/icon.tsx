import { createEffect, createSignal, For, merge, omit, Show, untrack } from "solid-js";
import { sharedConfig } from "solid-js/internal";
import { isServer, type JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/icon";
import { loadedIcon, loadIcon, type IconSource } from "@culmen/icons";

type IconSpecProps = SpecProps<typeof spec>;

export type IconSize = NonNullable<IconSpecProps["size"]>;

interface IconBaseProps
  extends
    IconSpecProps,
    Omit<
      JSX.SvgSVGAttributes<SVGSVGElement>,
      keyof IconSpecProps | "children" | "role" | "aria-label" | "aria-hidden"
    > {
  icon: IconSource;
}

export type IconProps = IconBaseProps &
  ({ label: string; decorative?: never } | { decorative: true; label?: never });

const settle = (event: { currentTarget: Element }) =>
  event.currentTarget.removeAttribute("data-enter");

export function Icon(props: IconProps) {
  const merged = merge({ size: "md", twoTone: false, animated: false } as const, props);
  const rest = omit(merged, "size", "twoTone", "animated", "icon", "label", "decorative", "class");
  const waits = isServer || sharedConfig.hydrating;
  const [loaded, setLoaded] = createSignal<string>();
  const drawing = () => {
    if (typeof merged.icon !== "string") return merged.icon;
    return loaded() === undefined && waits ? undefined : loadedIcon(merged.icon);
  };
  createEffect(
    () => (typeof merged.icon === "string" ? merged.icon : undefined),
    (name) => {
      if (name)
        loadIcon(name).then(
          () => setLoaded(name),
          () => {},
        );
    },
  );
  let settled = false;
  createEffect(
    () => drawing() !== undefined,
    (drawn) => {
      settled ||= drawn;
    },
  );
  return (
    <svg
      viewBox={drawing() && "0 0 24 24"}
      {...rest}
      class={["culmen-icon", merged.class]}
      data-size={merged.size}
      data-two-tone={merged.twoTone ? "" : undefined}
      data-animated={merged.animated ? "" : undefined}
      role={merged.label === undefined ? undefined : "img"}
      aria-label={merged.label}
      aria-hidden={merged.label === undefined ? "true" : undefined}
    >
      <Show when={drawing()}>
        {(imported) => (
          <g style={imported().style}>
            <For each={imported().paths} keyed={(path) => path.d}>
              {(path) => {
                const entry = settled ? (untrack(path).pathLength ? "draw" : "grow") : undefined;
                return <path {...path()} data-enter={entry} onAnimationEnd={entry && settle} />;
              }}
            </For>
          </g>
        )}
      </Show>
    </svg>
  );
}
