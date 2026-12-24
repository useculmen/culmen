const generated =
  /^(?:id|value|checked|for|name|data-surface-id|aria-(?:labelledby|describedby|controls|owns))$/;

const styleOf = (element: Element) =>
  element instanceof HTMLElement ? element.style.cssText : element.getAttribute("style");

export const outline = (element: Element): string =>
  [
    `<${element.localName}${[...element.attributes]
      .filter(({ name }) => !generated.test(name))
      .map(({ name, value }) => ` ${name}="${name === "style" ? styleOf(element) : value}"`)
      .toSorted()
      .join("")}>`,
    ...(element instanceof HTMLInputElement ? [`  ${element.value} ${element.checked}`] : []),
    ...(element instanceof HTMLTextAreaElement ? [`  ${element.value}`] : []),
    ...[...(element instanceof HTMLTextAreaElement ? [] : element.childNodes)].flatMap((node) =>
      node instanceof Element
        ? outline(node)
            .split("\n")
            .map((line) => `  ${line}`)
        : node instanceof Text && node.data.trim() !== ""
          ? `  ${node.data}`
          : [],
    ),
  ].join("\n");
