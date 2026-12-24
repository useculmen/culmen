import { merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { aiLabelMessages, type SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/ai-label";
import { generateIcon } from "@culmen/icons";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";

type AiLabelSpecProps = SpecProps<typeof spec>;

export type AiWork = NonNullable<AiLabelSpecProps["work"]>;
export type AiConfidence = NonNullable<AiLabelSpecProps["confidence"]>;

export interface AiLabelProps
  extends AiLabelSpecProps, Omit<JSX.HTMLAttributes<HTMLSpanElement>, keyof AiLabelSpecProps> {}

export function AiLabel(props: AiLabelProps) {
  const { t } = useMessages(aiLabelMessages);
  const merged = merge({ work: "written", confidence: "unstated" } as const, props);
  const rest = omit(merged, "work", "confidence", "class", "children");
  const stated = () => (merged.confidence === "unstated" ? undefined : merged.confidence);
  return (
    <span
      {...rest}
      class={["culmen-ai-label", merged.class]}
      data-work={merged.work}
      data-confidence={merged.confidence}
    >
      <Icon class="culmen-ai-label__icon" icon={generateIcon} size="sm" decorative />
      <span class="culmen-ai-label__work">{t(`aiLabel.${merged.work}`)}</span>
      <Show when={stated()}>
        {(confidence) => (
          <span class="culmen-ai-label__confidence">{t(`aiLabel.${confidence()}`)}</span>
        )}
      </Show>
      <Show when={merged.children}>
        {(reason) => <span class="culmen-ai-label__reason">{reason()}</span>}
      </Show>
    </span>
  );
}
