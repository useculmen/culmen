import { DEV, For, Show, createContext, merge, omit, untrack, useContext } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/icon";
import type { IconSource } from "@culmen/icons";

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

let warnedMissingSprite = false;

export function Icon(props: IconProps) {
  const merged = merge({ size: "md", twoTone: false, animated: false } as const, props);
  const rest = omit(merged, "size", "twoTone", "animated", "icon", "label", "decorative", "class");
  const sprite = useContext(Sprite);
  const drawing = () => (typeof merged.icon === "string" ? undefined : merged.icon);
  if (DEV && !warnedMissingSprite && !sprite && !untrack(drawing)) {
    warnedMissingSprite = true;
    console.warn(
      "Culmen Icon was given an icon by name without an IconProvider, so it draws nothing. Import the icon from @culmen/icons, or wrap the app in IconProvider with the URL of @culmen/icons/sprite.svg.",
    );
  }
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
        fallback={<use href={`${sprite?.sprite() ?? ""}#${merged.icon as string}`} />}
      >
        {(imported) => (
          <g style={imported().style}>
            <For each={imported().paths}>{(path) => <path {...path} />}</For>
          </g>
        )}
      </Show>
    </svg>
  );
}
