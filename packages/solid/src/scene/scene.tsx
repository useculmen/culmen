import { For, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SceneDrawing } from "@culmen/icons/scenes";

export interface SceneProps extends Omit<
  JSX.SvgSVGAttributes<SVGSVGElement>,
  "children" | "role" | "aria-label" | "aria-labelledby" | "aria-hidden" | "viewBox"
> {
  scene: SceneDrawing;
}

export function Scene(props: SceneProps) {
  const rest = omit(props, "scene", "class");
  return (
    <svg {...rest} class={["culmen-scene", props.class]} viewBox="0 0 200 150" aria-hidden="true">
      <For each={props.scene.shapes} keyed={false}>
        {(shape) => (
          <path
            d={shape().d}
            data-fill={shape().fill}
            data-stroke={shape().stroke}
            stroke-width={shape().width}
          />
        )}
      </For>
    </svg>
  );
}
