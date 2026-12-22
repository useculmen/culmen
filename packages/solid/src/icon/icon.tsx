import {
  For,
  Show,
  createContext,
  createEffect,
  createSignal,
  merge,
  omit,
  untrack,
  useContext,
} from "solid-js";
import type { JSX } from "@solidjs/web";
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

export interface IconProviderProps {
  sprite: string;
  children: JSX.Element;
}

const Sprite = createContext<{ sprite: () => string } | null>(null);

export function IconProvider(props: IconProviderProps) {
  return <Sprite value={{ sprite: () => props.sprite }}>{props.children}</Sprite>;
}

const settle = (event: { currentTarget: Element }) =>
  event.currentTarget.removeAttribute("data-enter");

export function Icon(props: IconProps) {
  const merged = merge({ size: "md", twoTone: false, animated: false } as const, props);
  const rest = omit(merged, "size", "twoTone", "animated", "icon", "label", "decorative", "class");
  const sprite = useContext(Sprite);
  const [loaded, setLoaded] = createSignal<string>();
  const drawing = () => {
    if (typeof merged.icon !== "string") return merged.icon;
    return !sprite && loaded() !== undefined ? loadedIcon(merged.icon) : undefined;
  };
  createEffect(
    () => (sprite || typeof merged.icon !== "string" ? undefined : merged.icon),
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
    () => sprite !== null || drawing() !== undefined,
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
      <Show
        when={drawing()}
        fallback={
          <Show when={sprite && (merged.icon as string)} keyed>
            {(name) => (
              <use
                href={`${sprite!.sprite()}#${name}`}
                data-enter={settled ? "grow" : undefined}
                onAnimationEnd={settled ? settle : undefined}
              />
            )}
          </Show>
        }
      >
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
