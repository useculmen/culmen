import { defineConfig } from "@terrazzo/cli";
import css from "@terrazzo/plugin-css";
import { transformCSSValue } from "@terrazzo/token-tools/css";

import { moreContrast } from "./src/more-contrast.ts";

const variable = (id: string) => `--culmen-${id.replaceAll(".", "-")}`;

const tailwindNamespaces: [prefix: string, namespace: string | undefined][] = [
  ["color.bg.", "background-color"],
  ["color.fg.", "text-color"],
  ["color.border.", "border-color"],
  ["color.shadow", undefined],
  ["color.", "color"],
  ["space.", "spacing"],
  ["size.", "spacing"],
  ["radius.", "radius"],
  ["border.width.", "border-width"],
  ["focus.ring.", undefined],
  ["font.family.", "font"],
  ["font.size.", "text"],
  ["font.weight.", "font-weight"],
  ["font.letter-spacing.", "tracking"],
  ["font.line-height.", "leading"],
  ["shadow.", "shadow"],
  ["duration.", "transition-duration"],
  ["easing.", "ease"],
  ["edge.", undefined],
];

const tailwindKey = (id: string) => {
  const match = tailwindNamespaces.find(([prefix]) => id.startsWith(prefix));
  if (!match) throw new Error(`Token ${id} has no Tailwind namespace in terrazzo.config.ts`);
  const [prefix, namespace] = match;
  if (!namespace) return undefined;
  const name = id
    .slice(prefix.length)
    .replaceAll(".", "-")
    .replace(/^(\d+)-(\d+)$/, "$1\\.$2");
  return `--${namespace}-${name}`;
};

type Modes = Partial<
  Record<"light" | "dark" | "light-contrast" | "dark-contrast", string> & { contrast: number }
>;

const reference = (alias: string) => `var(${variable(alias.slice(1, -1))})`;

const contrastValue = (modes: Modes) => {
  if (modes.contrast !== undefined) return String(modes.contrast);
  const [light, dark] = [modes["light-contrast"], modes["dark-contrast"]];
  if (!light && !dark) return undefined;
  return `light-dark(${reference(light ?? modes.light!)}, ${reference(dark ?? modes.dark!)})`;
};

export default defineConfig({
  tokens: ["./src/primitive.tokens.json", "./src/semantic.tokens.json", "./src/scale.tokens.json"],
  outDir: "./dist/",
  plugins: [
    css({
      filename: "tokens.css",
      baseSelector: ":root, .culmen",
      variableName: (token) => variable(token.id),
      transform(token, options) {
        const { light, dark } = token.mode;
        if (!light || !dark) return undefined;
        const value = (mode: typeof light) =>
          transformCSSValue({ ...token, ...mode } as typeof token, {
            ...options,
            transformAlias: (alias) => `var(${variable(alias.id)})`,
          });
        return `light-dark(${value(light)}, ${value(dark)})`;
      },
    }),
    {
      name: "culmen-contrast",
      build({ tokens, outputFile }) {
        const lines = Object.values(tokens).flatMap((token) => {
          const { mode = {} } = (token.originalValue?.$extensions ?? {}) as { mode?: Modes };
          const value = contrastValue(mode);
          return value ? [`${variable(token.id)}: ${value};`] : [];
        });
        outputFile("contrast.css", moreContrast(lines));
      },
    },
    {
      name: "culmen-tailwind",
      build({ tokens, outputFile }) {
        const lines = Object.values(tokens)
          .filter((token) => !token.source.filename?.endsWith("/primitive.tokens.json"))
          .flatMap((token) => {
            const key = tailwindKey(token.id);
            return key ? [`  ${key}: var(${variable(token.id)});`] : [];
          });
        outputFile("tailwind-theme.css", `@theme inline {\n${lines.join("\n")}\n}\n`);
      },
    },
  ],
});
