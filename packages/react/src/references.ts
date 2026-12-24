import type { References, ReferenceSurface } from "@culmen/core";
import { useEffect } from "react";

export const useReferenceSurface = (
  name: string | undefined,
  references: References | undefined,
  surface: ReferenceSurface,
) =>
  useEffect(
    () => (name === undefined ? undefined : references?.add(name, surface)),
    [name, references, surface],
  );
