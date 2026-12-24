import "@culmen/tokens/theme.css";
import "./preview.css";
import { specArgTypes, type ComponentSpec } from "@culmen/core";
import { addons } from "storybook/preview-api";
import type { Decorator, Preview } from "storybook-solidjs-vite";

globalThis.document?.body.classList.add("culmen");

const applyMode = (mode: unknown) => {
  if (mode === "light" || mode === "dark") document.body.dataset.mode = mode;
  else delete document.body.dataset.mode;
};

const applyContrast = (contrast: unknown) => {
  if (contrast === "more" || contrast === "standard") document.body.dataset.contrast = contrast;
  else delete document.body.dataset.contrast;
};

const channel = addons.getChannel();
for (const event of ["globalsUpdated", "setGlobals"])
  channel.on(event, ({ globals }: { globals: Record<string, unknown> }) => {
    if ("mode" in globals) applyMode(globals.mode);
    if ("contrast" in globals) applyContrast(globals.contrast);
  });

const followDocsPage = () => {
  if (window.parent === window) return;
  const parentBody = window.parent.document.body;
  if (!parentBody.classList.contains("culmen")) return;
  const copy = () => {
    applyMode(parentBody.dataset.mode);
    applyContrast(parentBody.dataset.contrast);
  };
  copy();
  new MutationObserver(copy).observe(parentBody, {
    attributes: true,
    attributeFilter: ["data-mode", "data-contrast"],
  });
};

try {
  followDocsPage();
} catch {}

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
  if (globals.contrast) applyContrast(globals.contrast);
  return Story();
};

const withDirection: Decorator = (Story, { globals }) => {
  if (globals.direction) document.body.dir = globals.direction;
  return Story();
};

const withGlobalArgs: Decorator = (Story, { globals, args, parameters }) => {
  const overrides = Object.fromEntries(
    ["density", "locale"]
      .filter(
        (name) =>
          globals[name] &&
          (name in args || name in ((parameters.spec as ComponentSpec | undefined)?.props ?? {})),
      )
      .map((name) => [name, globals[name]]),
  );
  if (globals.locale) document.body.lang = globals.locale;
  return Object.keys(overrides).length ? Story({ args: { ...args, ...overrides } }) : Story();
};

export default {
  argTypesEnhancers: [specControls],
  decorators: [withMode, withDirection, withGlobalArgs],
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
    contrast: {
      description: "Contrast",
      toolbar: {
        title: "Contrast",
        icon: "contrast",
        dynamicTitle: true,
        items: [
          { value: "system", title: "System contrast" },
          { value: "standard", title: "Standard contrast" },
          { value: "more", title: "High contrast" },
        ],
      },
    },
    density: {
      description: "Density, for components with a density prop",
      toolbar: {
        title: "Density",
        icon: "component",
        dynamicTitle: true,
        items: [
          { value: "comfortable", title: "Comfortable" },
          { value: "compact", title: "Compact" },
        ],
      },
    },
    locale: {
      description: "Locale, for components with a locale prop",
      toolbar: {
        title: "Locale",
        icon: "globe",
        dynamicTitle: true,
        items: [
          { value: "en-US", right: "en-US", title: "English" },
          { value: "de-DE", right: "de-DE", title: "German" },
          { value: "fr-FR", right: "fr-FR", title: "French" },
          { value: "ja-JP", right: "ja-JP", title: "Japanese" },
          { value: "ar-EG", right: "ar-EG", title: "Arabic" },
          { value: "hi-IN", right: "hi-IN", title: "Hindi" },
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
  parameters: {
    layout: "centered",
    backgrounds: { disable: true },
    docs: { codePanel: true, story: { inline: false, height: "18rem" } },
  },
} satisfies Preview;
