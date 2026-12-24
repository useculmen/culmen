import type { ChangeDetails } from "@culmen/core";
import type { A2uiValue } from "@culmen/core/adapters/a2ui";
import { useState } from "react";
import type { A2uiRendererProps } from "./types.ts";

export function useValue({ node, setValue }: Pick<A2uiRendererProps, "node" | "setValue">) {
  const given = node.props["value"];
  const isBound = Object.hasOwn(node.bindings, "value");
  const [own, setOwn] = useState({ given, value: given });
  if (!isBound && own.given !== given) setOwn({ given, value: given });
  const value = isBound || own.given !== given ? given : own.value;
  const change = (next: A2uiValue, details: ChangeDetails) => {
    setValue("value", next, details);
    if (!isBound && !details.canceled) setOwn({ given, value: next });
  };
  return [value, change] as const;
}
