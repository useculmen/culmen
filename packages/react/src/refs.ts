import type { Ref } from "react";

const attach = <T>(ref: Ref<T> | undefined, value: T): (() => void) => {
  if (typeof ref === "function") {
    const release = ref(value);
    return typeof release === "function" ? release : () => ref(null);
  }
  if (ref) ref.current = value;
  return () => {
    if (ref) ref.current = null;
  };
};

export const mergeRefs =
  <T>(...refs: (Ref<T> | undefined)[]) =>
  (value: T) => {
    const releases = refs.map((ref) => attach(ref, value));
    return () => {
      for (const release of releases) release();
    };
  };
