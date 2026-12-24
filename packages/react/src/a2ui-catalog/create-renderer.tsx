"use client";

import { keepEqual, stateProps, type ChangeDetails, type ComponentSpec } from "@culmen/core";
import type { A2uiValue } from "@culmen/core/adapters/a2ui";
import { a2uiProps, a2uiSlots } from "@culmen/core/adapters/a2ui-props";
import { useEffect, useMemo, useState, type ComponentType, type SyntheticEvent } from "react";
import type { A2uiRenderer, A2uiRendererProps } from "../a2ui-surface/types.ts";

type Fields = Readonly<Record<string, unknown>>;

type Reading = { readonly fields: Fields } | { readonly refused: RangeError };

function Refusal({ error }: { error: RangeError }) {
  useEffect(() => reportError(error), [error]);
  return null;
}

const createReader = (spec: ComponentSpec) => {
  const slotted = new Set(a2uiSlots(spec).map((path) => path.split("/")[0]!));
  let last: Fields = {};
  return (host: Pick<A2uiRendererProps, "node" | "errors" | "slot" | "media">): Reading => {
    try {
      const given = a2uiProps(spec, host);
      const names = Object.keys(given);
      const fields = Object.fromEntries(
        names.map((name) => [
          name,
          slotted.has(name) ? given[name] : keepEqual(last[name], given[name]),
        ]),
      );
      const isKept =
        names.length === Object.keys(last).length &&
        names.every((name) => Object.hasOwn(last, name) && Object.is(fields[name], last[name]));
      if (!isKept) last = fields;
      return { fields: last };
    } catch (error) {
      if (error instanceof RangeError) return { refused: error };
      throw error;
    }
  };
};

export const createA2uiRenderer = (
  spec: ComponentSpec,
  Rendered: ComponentType<Record<string, unknown>>,
): A2uiRenderer => {
  const states = Object.keys(spec.state ?? {});
  const isPressed = spec.actions?.["press"] !== undefined;

  return function Rendering({ node, errors, slot, media, setValue, dispatch }: A2uiRendererProps) {
    const [read] = useState(() => createReader(spec));
    const reading = useMemo(
      () => read({ node, errors, slot, media }),
      [read, node, errors, slot, media],
    );
    const callbacks = useMemo(
      () => ({
        ...Object.fromEntries(
          states.map((name) => [
            stateProps(name).change,
            (value: A2uiValue, details: ChangeDetails) => setValue(name, value, details),
          ]),
        ),
        ...(isPressed ? { onClick: (event: SyntheticEvent) => dispatch(event) } : {}),
      }),
      [setValue, dispatch],
    );
    if ("refused" in reading) return <Refusal error={reading.refused} />;
    return <Rendered {...reading.fields} {...callbacks} />;
  };
};
