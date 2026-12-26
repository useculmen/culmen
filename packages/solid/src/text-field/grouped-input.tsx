import type { JSX } from "@solidjs/web";
import { createComposition } from "@culmen/core/controls";
import type { GroupedText } from "@culmen/core/text-groups";
import { createEffect, omit, onSettled, untrack } from "solid-js";
import { callHandler } from "../change.ts";

interface GroupedInputProps
  extends
    Omit<JSX.InputHTMLAttributes<HTMLInputElement>, "value" | "defaultValue">,
    Omit<GroupedText, "maxLength"> {}

export function GroupedInput(props: GroupedInputProps) {
  const rest = omit(props, "groups", "value", "defaultValue", "onValueChange");
  const initial = untrack(() => props.value ?? props.defaultValue ?? "");
  const given = (): GroupedText => ({
    groups: props.groups,
    value: props.value,
    defaultValue: props.defaultValue,
    maxLength: props.maxlength,
    onValueChange: props.onValueChange,
  });
  let input!: HTMLInputElement;
  let watched: { follow: (next: GroupedText) => void; stop: () => void } | undefined;
  let isGone = false;
  const composition = createComposition();

  const load = async () => {
    const { watchTextGroups } = await import("@culmen/core/text-groups");
    await composition.ended();
    if (!isGone) watched ??= watchTextGroups(input, untrack(given), initial);
  };
  const loadSoon = () => {
    if (!watched) void load().catch(() => {});
  };

  createEffect(given, (now) => watched?.follow(now));
  onSettled(() => {
    loadSoon();
    return () => {
      isGone = true;
      watched?.stop();
    };
  });

  return (
    <input
      dir="ltr"
      {...rest}
      ref={[props.ref, (element) => (input = element)]}
      defaultValue={initial}
      onCompositionStart={(event) => {
        composition.start();
        callHandler(props.onCompositionStart, event);
      }}
      onCompositionEnd={(event) => {
        composition.end();
        callHandler(props.onCompositionEnd, event);
      }}
      onFocus={(event) => {
        loadSoon();
        callHandler(props.onFocus, event);
      }}
    />
  );
}
