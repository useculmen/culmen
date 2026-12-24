const block = (selector: string, lines: readonly string[]) =>
  `${selector} {\n${lines.map((line) => `  ${line}\n`).join("")}}\n`;

export const moreContrast = (lines: readonly string[]) =>
  [
    "@media (prefers-contrast: more) {\n",
    block('.culmen:not([data-contrast="standard"])', lines),
    "}\n",
    block('.culmen[data-contrast="more"]', lines),
  ].join("");
