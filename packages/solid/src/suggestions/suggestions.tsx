import { For, merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/suggestions";
import { Button } from "../button/button.tsx";

type SuggestionsSpecProps = SpecProps<typeof spec>;

export type SuggestionsLayout = NonNullable<SuggestionsSpecProps["layout"]>;

export interface SuggestionsProps
  extends
    SuggestionsSpecProps,
    Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof SuggestionsSpecProps | "onSelect" | "children"> {
  "aria-label": string;
  items: readonly string[];
  onSelect: (suggestion: string) => void;
}

export function Suggestions(props: SuggestionsProps) {
  const merged = merge({ layout: "wrap" } as const, props);
  const rest = omit(merged, "layout", "items", "onSelect", "class");
  return (
    <div
      {...rest}
      class={["culmen-suggestions", merged.class]}
      role="group"
      data-layout={merged.layout}
    >
      <For each={merged.items}>
        {(item) => (
          <Button
            class="culmen-suggestions__item"
            variant="outline"
            size="sm"
            onClick={() => merged.onSelect(item)}
          >
            {item}
          </Button>
        )}
      </For>
    </div>
  );
}
