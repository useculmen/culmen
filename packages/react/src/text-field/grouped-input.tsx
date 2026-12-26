"use client";

import { createComposition } from "@culmen/core/controls";
import type { GroupedText } from "@culmen/core/text-groups";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentPropsWithRef,
} from "react";
import { mergeRefs } from "../refs.ts";

const load = () => import("@culmen/core/text-groups");

type Watched = ReturnType<Awaited<ReturnType<typeof load>>["watchTextGroups"]>;

interface GroupedInputProps
  extends
    Omit<ComponentPropsWithRef<"input">, "value" | "defaultValue" | "maxLength">,
    Omit<GroupedText, "maxLength"> {
  maxLength?: number | undefined;
}

export function GroupedInput({
  groups,
  value,
  defaultValue,
  maxLength,
  onValueChange,
  onFocus,
  onCompositionStart,
  onCompositionEnd,
  ref,
  ...rest
}: GroupedInputProps) {
  const [initial] = useState(value ?? defaultValue ?? "");
  const [composition] = useState(createComposition);
  const input = useRef<HTMLInputElement>(null);
  const latest = useRef<GroupedText>(undefined);
  const watched = useRef<Watched>(undefined);
  const attach = useMemo(() => mergeRefs<HTMLInputElement>(input, ref), [ref]);
  const start = useCallback(async () => {
    if (watched.current) return;
    const { watchTextGroups } = await load();
    await composition.ended();
    if (input.current && !watched.current)
      watched.current = watchTextGroups(input.current, latest.current!, initial);
  }, [composition, initial]);

  useLayoutEffect(() => {
    latest.current = { groups, value, defaultValue, maxLength, onValueChange };
    watched.current?.follow(latest.current);
  });
  useEffect(() => {
    start().catch(() => {});
    return () => {
      watched.current?.stop();
      watched.current = undefined;
    };
  }, [start]);

  return (
    <input
      dir="ltr"
      {...rest}
      ref={attach}
      maxLength={maxLength}
      defaultValue={initial}
      onCompositionStart={(event) => {
        composition.start();
        onCompositionStart?.(event);
      }}
      onCompositionEnd={(event) => {
        composition.end();
        onCompositionEnd?.(event);
      }}
      onFocus={(event) => {
        start().catch(() => {});
        onFocus?.(event);
      }}
    />
  );
}
