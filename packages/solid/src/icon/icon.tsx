import { createContext, merge, omit, useContext } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/icon";
import type { IconName } from "@culmen/icons";

type IconSpecProps = SpecProps<typeof spec>;

export type IconSize = NonNullable<IconSpecProps["size"]>;

interface IconBaseProps
  extends
    IconSpecProps,
    Omit<
      JSX.SvgSVGAttributes<SVGSVGElement>,
      keyof IconSpecProps | "children" | "role" | "aria-label" | "aria-hidden"
    > {
  name: IconName;
}

export type IconProps = IconBaseProps &
  ({ label: string; decorative?: never } | { decorative: true; label?: never });

export interface IconProviderProps {
  sprite: string;
  children: JSX.Element;
}

const Sprite = createContext<{ sprite: () => string }>({ sprite: () => "" });

export function IconProvider(props: IconProviderProps) {
  return <Sprite value={{ sprite: () => props.sprite }}>{props.children}</Sprite>;
}

export function Icon(props: IconProps) {
  const merged = merge({ size: "md" } as const, props);
  const rest = omit(merged, "size", "name", "label", "decorative", "class");
  const sprite = useContext(Sprite);
  return (
    <svg
      {...rest}
      class={["culmen-icon", merged.class]}
      data-size={merged.size}
      role={merged.label === undefined ? undefined : "img"}
      aria-label={merged.label}
      aria-hidden={merged.label === undefined ? "true" : undefined}
    >
      <use href={`${sprite.sprite()}#${merged.name}`} />
    </svg>
  );
}
