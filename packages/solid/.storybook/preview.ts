import "@culmen/tokens/theme.css";
import { specArgTypes, type ComponentSpec } from "@culmen/core";
import type { Preview } from "storybook-solidjs-vite";

const specControls: NonNullable<Preview["argTypesEnhancers"]>[number] = ({
  argTypes,
  parameters,
}) => {
  const spec = parameters.spec as ComponentSpec | undefined;
  return spec ? { ...argTypes, ...specArgTypes(spec) } : argTypes;
};

export default {
  argTypesEnhancers: [specControls],
  parameters: { layout: "centered" },
} satisfies Preview;
