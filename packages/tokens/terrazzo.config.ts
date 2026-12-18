import { defineConfig } from "@terrazzo/cli";
import css from "@terrazzo/plugin-css";
import { transformCSSValue } from "@terrazzo/token-tools/css";

const variable = (id: string) => `--culmen-${id.replaceAll(".", "-")}`;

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
  ],
});
