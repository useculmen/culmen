interface Style {
  bold: boolean;
  italic: boolean;
  strike: boolean;
  keepsSpace: boolean;
}

interface Part {
  text: string;
  loose: boolean;
  item: boolean;
}

const skipped = new Set(["SCRIPT", "STYLE", "TEMPLATE", "HEAD", "TITLE", "META", "LINK"]);
const blocks = new Set(
  "ADDRESS ARTICLE ASIDE BLOCKQUOTE CAPTION DD DETAILS DIV DL DT FIGCAPTION FIGURE FOOTER FORM H1 H2 H3 H4 H5 H6 HEADER HR LI MAIN NAV OL P PRE SECTION SUMMARY TABLE TBODY TD TFOOT TH THEAD TR UL".split(
    " ",
  ),
);
const loose = new Set(["P", "H1", "H2", "H3", "H4", "H5", "H6", "BLOCKQUOTE", "PRE", "TABLE"]);
const semantic = "a, b, strong, i, em, s, del, strike, ul, ol, table, h1, h2, h3, h4, h5, h6";
const plain: Style = { bold: false, italic: false, strike: false, keepsSpace: false };
const keptSpace = "\uE000";
const keptLine = "\uE001";
const isSpace = (char: string | undefined) => char !== undefined && /[\s\uE000\uE001]/.test(char);

const cutEdges = (text: string): [before: string, inner: string, after: string] => {
  let start = 0;
  let end = text.length;
  while (start < end && isSpace(text[start])) start += 1;
  while (end > start && isSpace(text[end - 1])) end -= 1;
  return [text.slice(0, start), text.slice(start, end), text.slice(end)];
};

const styleOf = (element: HTMLElement, outer: Style): Style => {
  const { fontWeight, fontStyle, textDecoration, textDecorationLine, whiteSpace } = element.style;
  const tag = element.tagName;
  return {
    bold: fontWeight
      ? fontWeight === "bold" || Number(fontWeight) >= 600
      : outer.bold || tag === "B" || tag === "STRONG",
    italic: fontStyle ? fontStyle === "italic" : outer.italic || tag === "I" || tag === "EM",
    strike:
      outer.strike ||
      ["S", "DEL", "STRIKE"].includes(tag) ||
      `${textDecoration} ${textDecorationLine}`.includes("line-through"),
    keepsSpace: whiteSpace ? /^(?:pre|break-spaces)/.test(whiteSpace) : outer.keepsSpace,
  };
};

const around = (text: string, mark: string) =>
  text
    .split(/([\n\uE001])/)
    .map((line) => {
      const [before, inner, after] = cutEdges(line);
      return inner === "" ? line : `${before}${mark}${inner}${mark}${after}`;
    })
    .join("");

const marked = (text: string, { bold, italic, strike }: Style, insideWord: boolean) => {
  let result = text;
  if (strike) result = around(result, "~~");
  if (italic) result = around(result, insideWord ? "*" : "_");
  if (bold) result = around(result, "**");
  return result;
};

const codeSpan = (text: string) =>
  text.trim() === "" ? text : text.includes("`") ? `\`\` ${text} \`\`` : `\`${text}\``;

const linked = (link: HTMLElement, text: string) => {
  const href = link.getAttribute("href") ?? "";
  if (!/^https?:\/\//i.test(href)) return text;
  const [before, label, after] = cutEdges(text);
  if (label === "" || label === href) return text;
  if (label.startsWith("@")) return `${before}${label} (${href})${after}`;
  const target = href.replace(/\s/g, "%20").replaceAll("(", "%28").replaceAll(")", "%29");
  return `${before}[${label}](${target})${after}`;
};

const wordStyle = (element: Element) => element.getAttribute("style") ?? "";
const isWordMarker = (element: Element) => /mso-list:\s*ignore/i.test(wordStyle(element));
const wordLevel = (element: Element) =>
  Number(/mso-list:[^;]*\blevel(\d)/i.exec(wordStyle(element))?.[1] ?? 0);

const looksJoined = (left: string, right: string) =>
  /[\p{L}\p{N}]\n[\p{L}\p{N}]/u.test(`${left}\n${right}`);

const inlineText = (nodes: Iterable<Node>, outer: Style): string => {
  const runs: { text: string; style: Style }[] = [];
  const add = (text: string, style: Style) => {
    const last = runs.at(-1);
    const joins =
      last &&
      last.style.bold === style.bold &&
      last.style.italic === style.italic &&
      last.style.strike === style.strike;
    if (joins) last.text += text;
    else if (text !== "") runs.push({ text, style });
  };
  const visit = (node: Node, style: Style) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.nodeValue!.replaceAll("\u00A0", " ");
      return add(
        style.keepsSpace
          ? text
              .replace(/\r?\n/g, keptLine)
              .replace(/ {2,}|\t|(?<=\uE001) /g, (run) => run.replaceAll(" ", keptSpace))
          : text.replace(/[\t\n\r ]+/g, " "),
        style,
      );
    }
    if (!(node instanceof HTMLElement) || skipped.has(node.tagName) || isWordMarker(node)) return;
    if (node.tagName === "BR") return add("\n", style);
    const own = styleOf(node, style);
    if (node.tagName === "CODE") return add(codeSpan(node.textContent), own);
    if (node.tagName === "A")
      return add(
        linked(node, inlineText(node.childNodes, { ...plain, keepsSpace: own.keepsSpace })),
        own,
      );
    for (const child of node.childNodes) visit(child, own);
  };
  for (const node of nodes) visit(node, outer);
  const joined = runs
    .map(({ text, style }, index) => {
      const before = runs[index - 1]?.text ?? "";
      const after = runs[index + 1]?.text ?? "";
      return marked(text, style, looksJoined(before, text) || looksJoined(text, after));
    })
    .join("")
    .replace(/ *\n */g, "\n")
    .replace(/ {2,}/g, " ");
  const [before, inner] = cutEdges(joined);
  return inner && before.replace(/^[\s\uE001]+/, "") + inner;
};

const indented = (text: string, first: string, next: string) =>
  text
    .split("\n")
    .map((line, index) => (index === 0 ? first : line === "" ? "" : next) + line)
    .join("\n");

const holdsBlock = (node: Node): boolean =>
  node instanceof HTMLElement &&
  (blocks.has(node.tagName) || [...node.childNodes].some(holdsBlock));

const listText = (list: HTMLElement, style: Style) => {
  let count = Number(list.getAttribute("start") ?? 1) || 1;
  let inset = "  ";
  return [...list.children]
    .flatMap((item) => {
      if (!(item instanceof HTMLElement)) return [];
      const nested = item.tagName === "UL" || item.tagName === "OL";
      const text = blockText(nested ? [item] : item.childNodes, styleOf(item, style), true);
      if (text === "") return [];
      if (nested) return [indented(text, inset, inset)];
      const mark = list.tagName === "OL" ? `${count++}. ` : "- ";
      inset = " ".repeat(mark.length);
      return [indented(text, mark, inset)];
    })
    .join("\n");
};

const wordItem = (element: HTMLElement, level: number, style: Style) => {
  const marker = [...element.querySelectorAll("span")].find(isWordMarker)?.textContent.trim() ?? "";
  const number = /^\(?(?:(\d+)|[a-z]+)[.)]/i.exec(marker);
  const mark = number ? `${number[1] ?? 1}. ` : "- ";
  const inset = "   ".repeat(level - 1);
  const text = inlineText(element.childNodes, styleOf(element, style));
  return text && indented(text, `${inset}${mark}`, `${inset}${" ".repeat(mark.length)}`);
};

const tableText = (table: HTMLTableElement) => {
  const rows = [...table.rows].map((row) => [...row.cells]);
  const caption = table.caption ? inlineText(table.caption.childNodes, plain) : "";
  const isLayout = table.querySelector("table") !== null || rows.every((row) => row.length < 2);
  const cellText = (cell: HTMLElement) =>
    blockText(cell.childNodes, plain, true)
      .replace(/\s*\n\s*/g, " ")
      .replaceAll("|", "\\|");
  const [head, ...body] = rows.filter((row) => row.length > 0).map((row) => row.map(cellText));
  const content = isLayout
    ? rows
        .flat()
        .map((cell) => blockText(cell.childNodes, plain))
        .filter(Boolean)
        .join("\n")
    : [head!, head!.map(() => "---"), ...body].map((row) => `| ${row.join(" | ")} |`).join("\n");
  return [caption, content].filter(Boolean).join("\n\n");
};

const codeText = (node: Node): string =>
  node.nodeName === "BR"
    ? "\n"
    : node.nodeType === Node.TEXT_NODE
      ? node.nodeValue!
      : [...node.childNodes].map(codeText).join("");

const fenced = (text: string, language = "") => {
  const longest = Math.max(2, ...(text.match(/`+/g) ?? []).map((run) => run.length));
  const fence = "`".repeat(longest + 1);
  return `${fence}${language}\n${text.replace(/\n$/, "")}\n${fence}`;
};

const elementText = (element: HTMLElement, style: Style): string => {
  const tag = element.tagName;
  if (skipped.has(tag)) return "";
  if (tag === "HR") return "---";
  if (tag === "PRE") return fenced(codeText(element), element.dataset["language"]);
  if (tag === "UL" || tag === "OL") return listText(element, style);
  if (element instanceof HTMLTableElement) return tableText(element);
  if (tag === "A") {
    const label = blockText(element.childNodes, plain, true);
    return linked(element, label.replace(/^#+ /gm, "").replace(/\s*\n\s*/g, " "));
  }
  const heading = /^H([1-6])$/.exec(tag);
  if (heading) {
    const text = inlineText(element.childNodes, plain).replaceAll("\n", " ");
    return text && `${"#".repeat(Number(heading[1]))} ${text}`;
  }
  const text = blockText(element.childNodes, styleOf(element, style));
  return tag === "BLOCKQUOTE" && text ? text.replace(/^/gm, "> ").replace(/^> $/gm, ">") : text;
};

const blockText = (nodes: Iterable<Node>, style: Style, tight = false): string => {
  const parts: Part[] = [];
  let run: Node[] = [];
  const add = (text: string, isLoose: boolean, item = false) => {
    if (text !== "") parts.push({ text, loose: isLoose && !tight, item });
  };
  const close = () => {
    add(inlineText(run, style), false);
    run = [];
  };
  for (const node of nodes) {
    if (!holdsBlock(node)) {
      run.push(node);
      continue;
    }
    close();
    const element = node as HTMLElement;
    const level = wordLevel(element);
    if (level > 0) {
      add(wordItem(element, level, style), true, true);
      continue;
    }
    const text = elementText(element, style);
    add(text, loose.has(element.tagName) || text.includes("\n\n"));
  }
  close();
  return parts
    .map(({ text, loose: isLoose, item }, index) => {
      const last = parts[index - 1];
      if (!last) return text;
      const apart = (isLoose || last.loose) && !(item && last.item);
      return `${apart ? "\n\n" : "\n"}${text}`;
    })
    .join("");
};

const isCopiedCode = (body: HTMLElement) =>
  body.firstElementChild instanceof HTMLElement &&
  body.firstElementChild.style.whiteSpace === "pre" &&
  body.querySelector(semantic) === null;

export const htmlToMarkdown = (html: string): string => {
  const { body } = new DOMParser().parseFromString(html, "text/html");
  if (isCopiedCode(body)) return "";
  return blockText(body.childNodes, plain).replaceAll(keptSpace, " ").replaceAll(keptLine, "\n");
};
