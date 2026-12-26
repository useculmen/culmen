import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { categories, storyTitle, type Category } from "../packages/core/src/index.ts";

const [name, category = ""] = process.argv.slice(2);

if (!name || !/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(name) || !Object.hasOwn(categories, category)) {
  console.error(
    `Usage: pnpm scaffold <name> <category>\n  name: kebab-case, such as date-range-picker\n  category: ${Object.keys(categories).join(", ")}`,
  );
  process.exit(1);
}

const pascal = name.replace(/(^|-)([a-z0-9])/g, (_, __, letter: string) => letter.toUpperCase());
const root = join(import.meta.dirname, "..");
const { version } = JSON.parse(readFileSync(join(root, "packages/core/package.json"), "utf8"));
const [major, minor] = version.split(".").map(Number);

const files: Record<string, string> = {
  [`packages/core/src/specs/${name}.ts`]: `import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "${pascal}",
  category: "${category}",
  status: "draft",
  since: "${major}.${minor + 1}",
  summary: "",
  parts: { root: { element: "div" } },
  props: {
    size: { type: ["md", "lg"], default: "md" },
  },
  other: {},
  markup: {
    html: '<div class="culmen-${name}"></div>',
    slots: { children: ".culmen-${name}" },
    attributes: { size: "data-size" },
  },
  dataAttributes: ["data-size"],
  cssVars: ["--culmen-${name}-gap"],
  keyboard: {},
  a11y: { role: "none", wcag: [] },
  useWhen: [],
  doNotUseWhen: [],
});
`,
  [`packages/css/src/${name}.css`]: `@layer culmen.components {
  .culmen-${name} {
    --culmen-${name}-gap: var(--culmen-space-2);

    display: grid;
    gap: var(--culmen-${name}-gap);
    color: var(--culmen-color-fg-default);
    font-family: var(--culmen-font-family-text);
    font-size: var(--culmen-font-size-300);

    &[data-size="lg"] {
      --culmen-${name}-gap: var(--culmen-space-4);
    }
  }
}
`,
  [`packages/css/src/${name}.test.ts`]: `import "./${name}.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describe${pascal} } from "@culmen/conformance/${name}";
import spec from "@culmen/core/specs/${name}";

describe${pascal}(renderMarkup(spec));
`,
  [`packages/conformance/src/${name}.ts`]: `import spec from "@culmen/core/specs/${name}";
import { describe, expect, test } from "vitest";
import { describeStatic, type StaticRender } from "./static.ts";

export type Render = StaticRender<typeof spec>;

export function describe${pascal}(render: Render) {
  const mount = describeStatic(spec, render, { children: "${pascal}" });

  describe("${pascal} layout", () => {
    test("widens its gap at the large size", () => {
      const gaps = spec.props.size.type.map((size) =>
        parseFloat(getComputedStyle(mount({ size })).rowGap),
      );
      expect(gaps).toEqual(gaps.toSorted((a, b) => a - b));
      expect(new Set(gaps).size).toBe(gaps.length);
    });
  });
}
`,
  [`packages/solid/src/${name}/${name}.tsx`]: `import { merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/${name}";

type ${pascal}SpecProps = SpecProps<typeof spec>;

export interface ${pascal}Props
  extends ${pascal}SpecProps, Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof ${pascal}SpecProps> {}

export function ${pascal}(props: ${pascal}Props) {
  const merged = merge({ size: "md" } as const, props);
  const rest = omit(merged, "size", "class");
  return <div {...rest} class={["culmen-${name}", merged.class]} data-size={merged.size} />;
}
`,
  [`packages/solid/src/${name}/index.ts`]: `export { ${pascal} } from "./${name}.tsx";
export type { ${pascal}Props } from "./${name}.tsx";
`,
  [`packages/solid/src/${name}/${name}.test.tsx`]: `import "@culmen/css/${name}.css";
import { describe${pascal} } from "@culmen/conformance/${name}";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { ${pascal} } from "./${name}.tsx";

describe${pascal}((props, container) => {
  const dispose = render(() => <${pascal} {...props} />, container);
  flush();
  return dispose;
});
`,
  [`packages/solid/src/${name}/example.tsx`]: `import "@culmen/css/${name}.css";
import { ${pascal} } from "./${name}.tsx";

export function Example() {
  return <${pascal}>${pascal}</${pascal}>;
}
`,
  [`packages/solid/src/${name}/${name}.stories.tsx`]: `import "@culmen/css/${name}.css";
import spec from "@culmen/core/specs/${name}";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { ${pascal} } from "./${name}.tsx";

const meta = {
  title: "${storyTitle({ name: pascal, category: category as Category })}",
  component: ${pascal},
  parameters: { spec },
  args: { children: "${pascal}" },
} satisfies Meta<typeof ${pascal}>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
`,
  [`.changeset/core-${name}.md`]: `---
"@culmen/core": minor
---

Add the ${pascal} spec as \`@culmen/core/specs/${name}\`.
`,
  [`.changeset/css-${name}.md`]: `---
"@culmen/css": minor
---

Add \`${name}.css\`.
`,
  [`.changeset/solid-${name}.md`]: `---
"@culmen/solid": minor
---

Add ${pascal}.
`,
};

const taken = Object.keys(files).filter((file) => existsSync(join(root, file)));
if (taken.length > 0) {
  console.error(`Nothing written. These files already exist:\n${taken.join("\n")}`);
  process.exit(1);
}

for (const [file, content] of Object.entries(files)) {
  mkdirSync(dirname(join(root, file)), { recursive: true });
  writeFileSync(join(root, file), content);
  console.log(`created ${file}`);
}

console.log(
  `\nNext: fill in summary, useWhen, doNotUseWhen and a11y.wcag in packages/core/src/specs/${name}.ts.\nGive every prop that props, data and state leave out a sentence in other.\npnpm check fails until the spec is complete.`,
);
