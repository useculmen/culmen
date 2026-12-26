import { stateProps, type ComponentSpec, type PropSpec } from "./spec.ts";

const everywhere: Readonly<Record<string, string>> = {
  "aria-label": "Its name, for screen readers",
  class: "Classes to add to the element",
  className: "Classes to add to the element",
  children: "What it holds",
  ref: "Gives the app the element",
  style: "Inline styles for the element",
};

const lookText = ({ type, default: initial }: PropSpec) =>
  `${type === "boolean" ? "true or false" : `One of ${type.join(", ")}`}. Default: ${initial}`;

const stateText = (spec: ComponentSpec, name: string) => {
  for (const [state, { holds }] of Object.entries(spec.state ?? {})) {
    const { value, initial, change } = stateProps(state);
    if (name === value) return holds;
    if (name === initial) return `${holds} at first, when the app does not pass ${value}`;
    if (name === change) return `Called with the new ${value} and why it changed`;
  }
  return undefined;
};

const own = <T>(values: Readonly<Record<string, T>> | undefined, name: string) =>
  values && Object.hasOwn(values, name) ? values[name] : undefined;

export const propText = (spec: ComponentSpec, name: string): string | undefined => {
  const look = own(spec.props, name);
  return (
    own(spec.data, name)?.holds ??
    stateText(spec, name) ??
    (look && lookText(look)) ??
    own(spec.other, name) ??
    own(everywhere, name)
  );
};
