import { merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import { reasoningMessages, reasoningLabel, type SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/reasoning";
import { createDisclosure, disclosureKeys, type DisclosureProps } from "../disclosure.ts";
import { useMessages } from "../locale/locale.tsx";

type ReasoningSpecProps = SpecProps<typeof spec>;

export interface ReasoningProps
  extends
    ReasoningSpecProps,
    DisclosureProps,
    Omit<
      JSX.DetailsHtmlAttributes<HTMLDetailsElement>,
      keyof ReasoningSpecProps | keyof DisclosureProps | "children"
    > {
  duration?: number;
  label?: string;
  children: JSX.Element;
}

export function Reasoning(props: ReasoningProps) {
  const { t } = useMessages(reasoningMessages);
  const merged = merge({ streaming: false } as const, props);
  const rest = omit(
    merged,
    "streaming",
    "duration",
    "label",
    "class",
    "children",
    ...disclosureKeys,
  );
  const disclosure = createDisclosure(merged);
  return (
    <details
      {...rest}
      open={disclosure.open()}
      onToggle={disclosure.onToggle}
      class={["culmen-reasoning", merged.class]}
      data-streaming={merged.streaming ? "" : undefined}
      aria-busy={merged.streaming ? "true" : undefined}
    >
      <summary onClick={disclosure.onPress} class="culmen-reasoning__summary">
        {merged.label ?? reasoningLabel(merged.streaming, merged.duration, t)}
      </summary>
      <div class="culmen-reasoning__content">{merged.children}</div>
    </details>
  );
}
