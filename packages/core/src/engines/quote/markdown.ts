import { htmlToMarkdown } from "../paste/index.ts";

const unquoted =
  "button, [hidden], [aria-hidden='true'], [role='status'], .culmen-code-block__header";

const codeText = (root: ParentNode) => {
  for (const line of root.querySelectorAll("[data-line]"))
    if (line.nextElementSibling && !line.textContent.endsWith("\n")) line.append("\n");
  return root.textContent ?? "";
};

const languageOf = (pre: Element) =>
  pre.querySelector<HTMLElement>("code[data-language]")?.dataset["language"] ??
  pre.closest("figure")?.querySelector(".culmen-code-block__language")?.textContent;

const setLanguage = (pre: HTMLElement, language: string | null | undefined) => {
  if (language) pre.dataset["language"] = language;
};

const quotedCode = (range: Range, code: Element) => {
  const text = codeText(range.cloneContents());
  const block = code.closest("pre");
  const quoted = document.createElement(block && text.trim().includes("\n") ? "pre" : "code");
  quoted.textContent = text.replace(/^\n+|\s+$/g, "");
  if (block && quoted instanceof HTMLPreElement) setLanguage(quoted, languageOf(block));
  return quoted;
};

const cellText = (range: Range, cell: Element) => {
  const part = range.cloneRange();
  if (!cell.contains(part.startContainer)) part.setStart(cell, 0);
  if (!cell.contains(part.endContainer)) part.setEnd(cell, cell.childNodes.length);
  return part;
};

const quotedTable = (range: Range, table: HTMLTableElement) => {
  const cells = [...table.querySelectorAll("th, td")].filter(
    (cell) => range.intersectsNode(cell) && cellText(range, cell).toString().trim() !== "",
  );
  if (cells.length === 1) return cellText(range, cells[0]!).cloneContents();
  const rows = new Set(cells.map((cell) => cell.closest("tr")!));
  const head = table.tHead?.rows[0];
  const quoted = document.createElement("table");
  for (const row of new Set([...(head ? [head] : []), ...rows])) quoted.append(row.cloneNode(true));
  return quoted;
};

const quotedList = (range: Range, list: Element) => {
  const quoted = list.cloneNode(false) as HTMLElement;
  if (list instanceof HTMLOListElement) {
    const before = [...list.children].findIndex((item) => range.intersectsNode(item));
    quoted.setAttribute("start", String(list.start + Math.max(before, 0)));
  }
  quoted.append(range.cloneContents());
  return quoted;
};

const formula = ".culmen-markdown__formula";

const formulaAt = (node: Node) =>
  (node instanceof Element ? node : node.parentElement)?.closest(formula);

const withWholeFormulas = (range: Range) => {
  const whole = range.cloneRange();
  const first = formulaAt(range.startContainer);
  const last = formulaAt(range.endContainer);
  if (first) whole.setStartBefore(first);
  if (last) whole.setEndAfter(last);
  return whole;
};

const quotedPart = (range: Range, around: Element) => {
  const code = around.closest("pre, code");
  if (code) return quotedCode(range, code);
  const table = around.closest("table");
  if (table && !around.closest("td, th, caption")) return quotedTable(range, table);
  return around.matches("ul, ol") ? quotedList(range, around) : range.cloneContents();
};

export const quoteToMarkdown = (selected: Range): string => {
  const range = withWholeFormulas(selected);
  const node = range.commonAncestorContainer;
  const around = node instanceof Element ? node : node.parentElement!;
  const quoted = document.createElement("div");
  if (/^(?:pre|break-spaces)/.test(getComputedStyle(around).whiteSpace))
    quoted.style.whiteSpace = "pre-wrap";
  quoted.append(quotedPart(range, around));
  for (const pre of quoted.querySelectorAll("pre")) {
    setLanguage(pre, pre.dataset["language"] ?? languageOf(pre));
    pre.textContent = codeText(pre);
  }
  for (const element of quoted.querySelectorAll(unquoted)) element.remove();
  for (const box of quoted.querySelectorAll<HTMLInputElement>("input[type='checkbox']"))
    box.replaceWith(box.checked ? "[x] " : "[ ] ");
  for (const drawn of quoted.querySelectorAll(formula)) {
    const source = document.createElement("span");
    source.style.whiteSpace = "pre";
    source.textContent =
      drawn.querySelector<MathMLElement>("[data-source]")?.dataset["source"] ?? drawn.textContent;
    drawn.replaceWith(source);
  }
  return htmlToMarkdown(quoted.outerHTML).trim();
};
