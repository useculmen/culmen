import type { Primitive } from "@ui-sdk/core";
import type { PrimitiveHandle } from "@ui-sdk/react/primitive";
import { useMemo } from "react";

export function useStableHandle<P extends Primitive>({
  primitive,
  instance,
}: PrimitiveHandle<P>): PrimitiveHandle<P> {
  return useMemo(
    () => ({
      primitive,
      instance,
      get state() {
        return instance.get();
      },
      get api() {
        return instance.api;
      },
    }),
    [primitive, instance],
  );
}
