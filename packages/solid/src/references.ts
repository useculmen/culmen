import type { ReferenceProps, ReferenceSurface } from "@culmen/core";
import { createEffect } from "solid-js";

export const createReferenceSurface = (props: ReferenceProps, surface: ReferenceSurface) =>
  createEffect(
    () => ({ name: props.surface, references: props.references }),
    ({ name, references }) => (name ? references?.add(name, surface) : undefined),
  );
