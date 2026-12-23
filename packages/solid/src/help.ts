import { children } from "solid-js";
import type { JSX } from "@solidjs/web";

export function createHelp(id: string, props: { description?: JSX.Element; error?: JSX.Element }) {
  const description = children(() => props.description);
  const error = children(() => props.error);
  return {
    description,
    error,
    describedBy: () => {
      const ids = [
        description() === undefined ? [] : `${id}-description`,
        error() === undefined ? [] : `${id}-error`,
      ].flat();
      return ids.length === 0 ? undefined : ids.join(" ");
    },
  };
}
