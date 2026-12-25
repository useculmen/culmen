import { children } from "solid-js";
import type { JSX } from "@solidjs/web";

export interface HelpProps {
  description?: JSX.Element;
  error?: JSX.Element;
  "aria-describedby"?: JSX.AriaAttributes["aria-describedby"];
}

export function createHelp(id: string, props: HelpProps) {
  const description = children(() => props.description);
  const error = children(() => props.error);
  return {
    description,
    error,
    describedBy: () => {
      const ids = [
        description() === undefined ? [] : `${id}-description`,
        error() === undefined ? [] : `${id}-error`,
        props["aria-describedby"] || [],
      ].flat();
      return ids.length === 0 ? undefined : ids.join(" ");
    },
  };
}
