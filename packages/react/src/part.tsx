import type { Primitive, PropsOf, SlotName } from "@ui-sdk/core";
import { usePart, type PartProps, type PrimitiveHandle } from "@ui-sdk/react/primitive";
import type { ComponentProps, JSX } from "react";

type PartOptions<
  P extends Primitive,
  S extends SlotName<P>,
  T extends keyof JSX.IntrinsicElements,
> = ComponentProps<T> & {
  [name: `data-${string}`]: string | undefined;
  of: PrimitiveHandle<P>;
  slot: S;
  keyed: PropsOf<P, S>;
  as: T;
  render?: PartProps<T>["render"];
};

export function Part<
  P extends Primitive,
  S extends SlotName<P>,
  T extends keyof JSX.IntrinsicElements,
>({ of, slot, keyed, as, ...rest }: PartOptions<P, S, T>) {
  return usePart(of, slot, keyed, rest as never, as);
}
