import type { Primitive } from "@ui-sdk/core";
import type { PrimitiveHandle } from "@ui-sdk/react/primitive";
import { useMemo } from "react";

const liveHandle = <P extends Primitive>(
  primitive: P,
  instance: PrimitiveHandle<P>["instance"],
): PrimitiveHandle<P> => ({
  primitive,
  instance,
  get state() {
    return instance.get();
  },
  get api() {
    return instance.api;
  },
});

export function useStableHandle<P extends Primitive>({
  primitive,
  instance,
}: PrimitiveHandle<P>): PrimitiveHandle<P> {
  return useMemo(() => liveHandle(primitive, instance), [primitive, instance]);
}
