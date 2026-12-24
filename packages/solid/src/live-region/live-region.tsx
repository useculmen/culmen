import { createSignal, merge, omit, onSettled, untrack } from "solid-js";
import type { JSX } from "@solidjs/web";
import { announceChanges, type SpecProps, type SpeechLevel } from "@culmen/core";
import type spec from "@culmen/core/specs/live-region";

type LiveRegionSpecProps = SpecProps<typeof spec>;

export interface LiveRegionProps
  extends
    LiveRegionSpecProps,
    Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof LiveRegionSpecProps | "aria-live"> {
  topic?: unknown;
  level?: SpeechLevel;
}

export function LiveRegion(props: LiveRegionProps) {
  const merged = merge({ politeness: "polite", level: "brief" } as const, props);
  const rest = omit(merged, "politeness", "topic", "level", "class");
  const [muted, setMuted] = createSignal(false);
  let region!: HTMLDivElement;
  onSettled(() => {
    setMuted(true);
    return announceChanges(region, () =>
      untrack(() => ({
        priority: merged.politeness === "assertive" ? "now" : "next",
        level: merged.level,
        ...(merged.topic !== undefined && { topic: merged.topic }),
      })),
    );
  });
  return (
    <div
      {...rest}
      ref={[merged.ref, (element) => (region = element)]}
      class={["culmen-live-region", merged.class]}
      aria-atomic="true"
      aria-live={muted() ? "off" : merged.politeness}
    />
  );
}
