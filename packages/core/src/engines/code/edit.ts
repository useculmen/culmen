const openers = "([{";
const closers = ")]}";

export const replaceText = (
  area: HTMLTextAreaElement,
  start: number,
  end: number,
  text: string,
): boolean => {
  if (area.disabled || area.readOnly) return false;
  if (area.value.slice(start, end) === text) return true;
  area.focus();
  area.setSelectionRange(start, end);
  const wrote = text
    ? document.execCommand("insertText", false, text)
    : document.execCommand("delete");
  if (wrote) return true;
  area.setRangeText(text, start, end, "end");
  area.dispatchEvent(
    new InputEvent("input", { bubbles: true, inputType: "insertReplacementText" }),
  );
  return true;
};

export const indentOf = (text: string): string => {
  const indents = Array.from(text.matchAll(/^([\t ]+)\S/gm), ([, space]) => space!);
  if (indents[0]?.startsWith("\t")) return "\t";
  const sizes = indents.map(({ length }) => length).filter((size) => size > 1);
  return " ".repeat(sizes.length === 0 ? 2 : Math.min(...sizes, 8));
};

export const lineBreakAt = (text: string, start: number, end: number) => {
  const line = text.slice(text.lastIndexOf("\n", start - 1) + 1, start);
  const space = /^[\t ]*/.exec(line)![0];
  const opener = openers.indexOf(line.trimEnd().at(-1) ?? " ");
  if (opener < 0) return { before: `\n${space}`, after: "" };
  const isClosed = text.slice(end).startsWith(closers[opener]!);
  return { before: `\n${space}${indentOf(text)}`, after: isClosed ? `\n${space}` : "" };
};

export const shiftLines = (text: string, start: number, end: number, isOut: boolean) => {
  const from = text.lastIndexOf("\n", start - 1) + 1;
  const last = end > start && text[end - 1] === "\n" ? end - 1 : end;
  const next = text.indexOf("\n", last);
  const to = next < 0 ? text.length : next;
  const unit = indentOf(text);
  const lines = text.slice(from, to).split("\n");
  const shifted = lines.map((line) => {
    if (!isOut) return line === "" && lines.length > 1 ? line : unit + line;
    if (line.startsWith("\t")) return line.slice(1);
    return line.slice(Math.min(/^ */.exec(line)![0].length, unit === "\t" ? 2 : unit.length));
  });
  const first = shifted[0]!.length - lines[0]!.length;
  const block = shifted.join("\n");
  return {
    from,
    to,
    text: block,
    start: Math.max(from, start + first),
    end: Math.max(from, end + block.length - (to - from)),
  };
};
