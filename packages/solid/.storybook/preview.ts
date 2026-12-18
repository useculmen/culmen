import "@culmen/tokens/theme.css";
import "./fonts.css";
import "./preview.css";
import { specArgTypes, type ComponentSpec } from "@culmen/core";
import type { Decorator, Preview } from "storybook-solidjs-vite";

document.body.classList.add("culmen");

const specControls: NonNullable<Preview["argTypesEnhancers"]>[number] = ({
  argTypes,
  parameters,
}) => {
  const spec = parameters.spec as ComponentSpec | undefined;
  return spec ? { ...argTypes, ...specArgTypes(spec) } : argTypes;
};

const withMode: Decorator = (Story, { globals }) => {
  if (globals.mode === "light" || globals.mode === "dark")
    document.body.dataset.mode = globals.mode;
  if (globals.mode === "system") delete document.body.dataset.mode;
  return Story();
};

const withDirection: Decorator = (Story, { globals }) => {
  if (globals.direction) document.body.dir = globals.direction;
  return Story();
};

export default {
  argTypesEnhancers: [specControls],
  decorators: [withMode, withDirection],
  tags: ["autodocs"],
  globalTypes: {
    mode: {
      description: "Color mode",
      toolbar: {
        title: "Mode",
        icon: "mirror",
        dynamicTitle: true,
        items: [
          { value: "system", icon: "browser", title: "System" },
          { value: "light", icon: "sun", title: "Light" },
          { value: "dark", icon: "moon", title: "Dark" },
        ],
      },
    },
    direction: {
      description: "Text direction",
      toolbar: {
        title: "Direction",
        icon: "transfer",
        dynamicTitle: true,
        items: [
          { value: "ltr", icon: "arrowright", title: "Left to right" },
          { value: "rtl", icon: "arrowleft", title: "Right to left" },
        ],
      },
    },
  },
  parameters: { layout: "centered", backgrounds: { disable: true }, docs: { codePanel: true } },
} satisfies Preview;
