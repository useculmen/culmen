import {
  baseKeymap,
  chainCommands,
  exitCode,
  lift,
  setBlockType,
  toggleMark,
  wrapIn,
} from "prosemirror-commands";
import { redo, undo } from "prosemirror-history";
import {
  InputRule,
  inputRules,
  textblockTypeInputRule,
  undoInputRule,
} from "prosemirror-inputrules";
import type { MarkType, Node, NodeType, ResolvedPos } from "prosemirror-model";
import { liftListItem, sinkListItem, splitListItem, wrapInList } from "prosemirror-schema-list";
import { NodeSelection, TextSelection, type Command, type EditorState } from "prosemirror-state";
import {
  addColumnAfter,
  addRowAfter,
  deleteColumn,
  deleteRow,
  deleteTable,
  goToNextCell,
  isInTable,
} from "prosemirror-tables";
import type {
  DocumentBlock,
  DocumentCommand,
  DocumentImage,
  DocumentList,
  DocumentTextStyle,
} from "./contract.ts";
import { documentSchema as schema, safeAddress } from "./schema.ts";

const { marks, nodes } = schema;

const ancestor = (position: ResolvedPos, matches: (node: Node) => boolean) => {
  for (let depth = position.depth; depth > 0; depth -= 1)
    if (matches(position.node(depth)))
      return { node: position.node(depth), at: position.before(depth), depth };
  return null;
};

const isList = ({ type }: Node) => type === nodes.bulletList || type === nodes.orderedList;

const listAt = ({ selection: { $from, $to } }: EditorState) => {
  const list = ancestor($from, isList);
  return list && $to.pos <= list.at + list.node.nodeSize ? list : null;
};

export const listKind = (state: EditorState): DocumentList | null => {
  const list = listAt(state);
  if (!list) return null;
  const item = ancestor(state.selection.$from, ({ type }) => type === nodes.listItem);
  if (item?.node.attrs["checked"] !== null) return "task";
  return list.node.type === nodes.orderedList ? "ordered" : "bullet";
};

export const blockKind = ({ selection: { $from } }: EditorState): DocumentBlock => {
  const { type, attrs } = $from.parent;
  if (type === nodes.heading) return `heading${attrs["level"]}` as DocumentBlock;
  return type === nodes.code ? "code" : "paragraph";
};

export const isInQuote = ({ selection: { $from } }: EditorState): boolean =>
  ancestor($from, ({ type }) => type === nodes.quote) !== null;

export const isStyled = (state: EditorState, type: MarkType): boolean => {
  const { from, to, empty, $from } = state.selection;
  return empty
    ? type.isInSet(state.storedMarks ?? $from.marks()) !== undefined
    : state.doc.rangeHasMark(from, to, type);
};

const linkOf = (node: Node | null) => node && marks.link.isInSet(node.marks);

const linkAround = (state: EditorState) => {
  const { $from, from, to, empty } = state.selection;
  if (!empty) return { from, to };
  const { parent } = $from;
  const start = $from.start();
  const here = linkOf($from.nodeAfter) ?? linkOf($from.nodeBefore);
  if (!here) return null;
  let found: { from: number; to: number } | null = null;
  parent.forEach((node, offset) => {
    if (!here.isInSet(node.marks)) {
      if (found && found.to < from) found = null;
      return;
    }
    const at = start + offset;
    if (found && found.to === at) found.to = at + node.nodeSize;
    else if (!found || found.to < from) found = { from: at, to: at + node.nodeSize };
  });
  return found as { from: number; to: number } | null;
};

export const linkHref = (state: EditorState): string | null => {
  const range = linkAround(state);
  let href: string | null = null;
  if (range)
    state.doc.nodesBetween(range.from, range.to, (node) => {
      href ??= marks.link.isInSet(node.marks)?.attrs["href"] ?? null;
    });
  return href;
};

const setLink =
  (href: string | null): Command =>
  (state, dispatch) => {
    const range = linkAround(state);
    if (href === null) {
      if (!range || linkHref(state) === null) return false;
      dispatch?.(state.tr.removeMark(range.from, range.to, marks.link));
      return true;
    }
    if (safeAddress(href) === null || !state.selection.$from.parent.type.allowsMarkType(marks.link))
      return false;
    const link = marks.link.create({ href: safeAddress(href) });
    const { tr } = state;
    if (range) tr.addMark(range.from, range.to, link);
    else tr.replaceSelectionWith(schema.text(safeAddress(href)!, [link]), false);
    dispatch?.(tr.removeStoredMark(marks.link).scrollIntoView());
    return true;
  };

export const imageAt = ({ selection }: EditorState): DocumentImage | null => {
  if (!(selection instanceof NodeSelection) || selection.node.type !== nodes.image) return null;
  const { src, alt } = selection.node.attrs;
  return { src, alt };
};

const otherScheme = /^(?!https?:)[a-z][a-z\d+.-]*:/i;

const setImage =
  ({ src, alt }: DocumentImage): Command =>
  (state, dispatch) => {
    const address = src.trim();
    if (address === "" || otherScheme.test(address)) return false;
    const { selection, tr } = state;
    if (imageAt(state)) {
      const { node, from } = selection as NodeSelection;
      const kept = src === node.attrs["src"] ? src : address;
      tr.setNodeMarkup(from, null, { ...node.attrs, src: kept, alt });
      tr.setSelection(NodeSelection.create(tr.doc, from));
    } else {
      const { parent } = selection.$from;
      const index = selection.$from.index();
      if (!parent.canReplaceWith(index, index, nodes.image)) return false;
      tr.replaceSelectionWith(nodes.image.create({ src: address, alt }), false);
    }
    dispatch?.(tr.scrollIntoView());
    return true;
  };

const setBlock =
  (block: DocumentBlock): Command =>
  (state, dispatch) => {
    if (isInTable(state)) return false;
    if (block === "paragraph") return setBlockType(nodes.paragraph)(state, dispatch);
    if (block === "code") return setBlockType(nodes.code)(state, dispatch);
    return setBlockType(nodes.heading, { level: Number(block.at(-1)) })(state, dispatch);
  };

const setChecked = (tr: EditorState["tr"], from: number, to: number, isTask: boolean) => {
  tr.doc.nodesBetween(from, to, (node, at, parent) => {
    const isInside = at >= from - 1;
    if (node.type !== nodes.listItem || !isInside || !parent) return;
    if ((node.attrs["checked"] !== null) !== isTask)
      tr.setNodeMarkup(at, null, { ...node.attrs, checked: isTask ? false : null });
  });
};

const toggleList =
  (kind: DocumentList): Command =>
  (state, dispatch) => {
    const type: NodeType = kind === "ordered" ? nodes.orderedList : nodes.bulletList;
    const current = listKind(state);
    if (current === kind) return liftListItem(nodes.listItem)(state, dispatch);
    const list = listAt(state);
    if (list) {
      const { tr } = state;
      if (list.node.type !== type) tr.setNodeMarkup(list.at, type);
      setChecked(tr, list.at + 1, list.at + list.node.nodeSize - 1, kind === "task");
      dispatch?.(tr);
      return true;
    }
    return wrapInList(type)(
      state,
      dispatch &&
        ((tr) => {
          const made = ancestor(tr.selection.$from, isList);
          if (made && kind === "task")
            setChecked(tr, made.at + 1, made.at + made.node.nodeSize - 1, true);
          dispatch(tr);
        }),
    );
  };

const toggleQuote: Command = (state, dispatch) =>
  isInQuote(state) ? lift(state, dispatch) : wrapIn(nodes.quote)(state, dispatch);

const insertBlock =
  (block: () => Node, focusInside: boolean): Command =>
  (state, dispatch) => {
    const { $from, $to } = state.selection;
    if (isInTable(state) || $from.depth === 0) return false;
    const isEmpty = $from.parent.isTextblock && $from.parent.content.size === 0;
    const index = $from.index(-1);
    if (!$from.node(-1).canReplaceWith(index, index, block().type)) return false;
    if (!dispatch) return true;
    const { tr } = state;
    const at = isEmpty ? $from.before() : $to.after();
    const node = block();
    if (isEmpty) tr.replaceWith(at, $from.after(), node);
    else tr.insert(at, node);
    const after = at + node.nodeSize;
    if (!focusInside && !tr.doc.resolve(after).nodeAfter)
      tr.insert(after, nodes.paragraph.create());
    tr.setSelection(TextSelection.near(tr.doc.resolve(focusInside ? at + 1 : after)));
    dispatch(tr.scrollIntoView());
    return true;
  };

const newTable = () =>
  nodes["table"]!.create(
    null,
    Array.from({ length: 3 }, (_, row) =>
      nodes["table_row"]!.create(
        null,
        Array.from({ length: 3 }, () =>
          (row === 0 ? nodes["table_header"]! : nodes["table_cell"]!).create(),
        ),
      ),
    ),
  );

export const commandFor = (command: DocumentCommand): Command => {
  switch (command.type) {
    case "style":
      return toggleMark(marks[command.style]);
    case "block":
      return setBlock(command.block);
    case "list":
      return toggleList(command.list);
    case "quote":
      return toggleQuote;
    case "link":
      return setLink(command.href);
    case "image":
      return setImage(command);
    case "table":
      return insertBlock(newTable, true);
    case "rule":
      return insertBlock(() => nodes.rule.create(), false);
    case "row":
      return addRowAfter;
    case "column":
      return addColumnAfter;
    case "deleteRow":
      return deleteRow;
    case "deleteColumn":
      return deleteColumn;
    case "deleteTable":
      return deleteTable;
    case "undo":
      return undo;
    case "redo":
      return redo;
  }
};

const inTableCell = (state: EditorState) =>
  isInTable(state) && state.selection instanceof TextSelection;

const nextRow: Command = (state, dispatch, view) => {
  if (!inTableCell(state)) return false;
  const { $from } = state.selection;
  const table = ancestor($from, ({ type }) => type === nodes["table"])!;
  const row = $from.index(table.depth);
  const column = $from.index(table.depth + 1);
  const go = (current: EditorState, run: (tr: EditorState["tr"]) => void) => {
    let at = table.at + 1;
    const updated = current.doc.nodeAt(table.at)!;
    for (let index = 0; index <= row; index += 1) at += updated.child(index).nodeSize;
    at += 1;
    for (let index = 0; index < column; index += 1)
      at += updated.child(row + 1).child(index).nodeSize;
    const { tr } = current;
    run(tr.setSelection(TextSelection.near(tr.doc.resolve(at + 1))).scrollIntoView());
  };
  if (row < table.node.childCount - 1) {
    if (dispatch) go(state, dispatch);
    return true;
  }
  if (!addRowAfter(state, dispatch)) return false;
  const count = table.node.childCount;
  if (dispatch && view?.state.doc.nodeAt(table.at)?.childCount === count + 1)
    go(view.state, dispatch);
  return true;
};

const splitItem: Command = (state, dispatch) => {
  const item = ancestor(state.selection.$from, ({ type }) => type === nodes.listItem);
  const isTask = item !== null && item.node.attrs["checked"] !== null;
  return splitListItem(nodes.listItem, isTask ? { checked: false } : undefined)(state, dispatch);
};

const toggleTask: Command = (state, dispatch) => {
  const item = ancestor(state.selection.$from, ({ type }) => type === nodes.listItem);
  if (!item || item.node.attrs["checked"] === null) return false;
  dispatch?.(
    state.tr.setNodeMarkup(item.at, null, {
      ...item.node.attrs,
      checked: !item.node.attrs["checked"],
    }),
  );
  return true;
};

const plainAtStart: Command = (state, dispatch) => {
  const { $from, empty } = state.selection;
  const { type } = $from.parent;
  if (!empty || $from.parentOffset > 0 || (type !== nodes.heading && type !== nodes.code))
    return false;
  return setBlockType(nodes.paragraph)(state, dispatch);
};

const hardBreak: Command = (state, dispatch) => {
  if (!state.selection.$from.parent.inlineContent || state.selection.$from.parent.type.spec.code)
    return false;
  dispatch?.(state.tr.replaceSelectionWith(nodes.break.create()).scrollIntoView());
  return true;
};

const lineBefore: Command = (state, dispatch) => {
  const { $from, empty } = state.selection;
  const first = state.doc.firstChild!;
  const isHeld = first.type.spec.code || first.type === nodes["table"];
  if (!empty || !isHeld || $from.pos > first.nodeSize) return false;
  const isInFirstRow = first.type !== nodes["table"] || $from.index(1) === 0;
  const isOnFirstLine = !$from.parent.textBetween(0, $from.parentOffset).includes("\n");
  if (!isInFirstRow || !isOnFirstLine) return false;
  if (dispatch) {
    const tr = state.tr.insert(0, nodes.paragraph.create());
    dispatch(tr.setSelection(TextSelection.create(tr.doc, 1)).scrollIntoView());
  }
  return true;
};

const style = (name: DocumentTextStyle) => commandFor({ type: "style", style: name });

const leaves = chainCommands(goToNextCell(1), sinkListItem(nodes.listItem));
const leavesBack = chainCommands(goToNextCell(-1), liftListItem(nodes.listItem));

export const documentKeys: Record<string, Command> = {
  ...baseKeymap,
  "Mod-z": undo,
  "Shift-Mod-z": redo,
  "Mod-y": redo,
  "Mod-b": style("strong"),
  "Mod-i": style("emphasis"),
  "Mod-e": style("codeSpan"),
  "Shift-Mod-x": style("delete"),
  "Shift-Mod-7": toggleList("ordered"),
  "Shift-Mod-8": toggleList("bullet"),
  "Shift-Mod-9": toggleList("task"),
  "Mod-Alt-0": setBlock("paragraph"),
  "Mod-Alt-1": setBlock("heading1"),
  "Mod-Alt-2": setBlock("heading2"),
  "Mod-Alt-3": setBlock("heading3"),
  Enter: chainCommands(nextRow, splitItem, baseKeymap["Enter"]!),
  "Shift-Enter": chainCommands(exitCode, hardBreak),
  "Mod-Enter": chainCommands(toggleTask, exitCode),
  Backspace: chainCommands(undoInputRule, plainAtStart, baseKeymap["Backspace"]!),
  Tab: leaves,
  "Shift-Tab": leavesBack,
  ArrowUp: lineBefore,
};

const styleRule = (pattern: RegExp, type: MarkType) =>
  new InputRule(pattern, (state, match, start, end) => {
    const text = match[2]!;
    const from = start + match[1]!.length;
    if (!state.doc.resolve(start).parent.type.allowsMarkType(type)) return null;
    if (state.doc.rangeHasMark(from, end, marks.codeSpan)) return null;
    const { tr } = state;
    const inner = state.doc.slice(from, end).content;
    const lead = (match[0].length - match[1]!.length - text.length) / 2;
    if (inner.size < lead + text.length) return null;
    tr.delete(from + lead + text.length, end).delete(from, from + lead);
    tr.addMark(from, from + text.length, type.create());
    return tr.removeStoredMark(type);
  });

const listRule = (
  pattern: RegExp,
  kind: DocumentList,
  startOf: (match: RegExpMatchArray) => { start?: number; checked?: boolean } = () => ({}),
) =>
  new InputRule(pattern, (state, match, start, end) => {
    const { tr } = state;
    const { start: first = 1, checked } = startOf(match);
    const inItem = ancestor(tr.doc.resolve(start), ({ type }) => type === nodes.listItem);
    tr.delete(start, end);
    if (inItem) {
      if (kind !== "task" || tr.doc.resolve(start).index(inItem.depth) > 0) return null;
      return tr.setNodeMarkup(inItem.at, null, { checked: checked ?? false });
    }
    const range = tr.doc.resolve(start).blockRange();
    const list = kind === "ordered" ? nodes.orderedList : nodes.bulletList;
    const parent = range?.parent;
    if (!range || !parent?.canReplaceWith(range.startIndex, range.endIndex, list)) return null;
    return tr.wrap(range, [
      { type: list, attrs: kind === "ordered" ? { start: first } : null },
      { type: nodes.listItem, attrs: { checked: kind === "task" ? (checked ?? false) : null } },
    ]);
  });

export const documentInputRules = inputRules({
  rules: [
    textblockTypeInputRule(/^(#{1,6})\s$/, nodes.heading, (match) => ({ level: match[1]!.length })),
    textblockTypeInputRule(/^```([\w+#-]*)\s$/, nodes.code, (match) => ({
      language: match[1] || null,
    })),
    new InputRule(/^>\s$/, (state, _, start, end) => {
      const tr = state.tr.delete(start, end);
      const range = tr.doc.resolve(start).blockRange();
      const parent = range?.parent;
      return range && parent?.canReplaceWith(range.startIndex, range.endIndex, nodes.quote)
        ? tr.wrap(range, [{ type: nodes.quote }])
        : null;
    }),
    listRule(/^[-*+]\s$/, "bullet"),
    listRule(/^(\d{1,9})[.)]\s$/, "ordered", (match) => ({ start: Number(match[1]) })),
    listRule(/^(?:[-*+]\s)?\[([ xX]?)\]\s$/, "task", (match) => ({
      checked: /x/i.test(match[1]!),
    })),
    new InputRule(/^(?:---|\*\*\*)$/, (state, _, start) => {
      const $start = state.doc.resolve(start);
      const index = $start.index(-1);
      if ($start.parent.type !== nodes.paragraph || $start.depth === 0) return null;
      if (!$start.node(-1).canReplaceWith(index, index, nodes.rule)) return null;
      const at = $start.before();
      const tr = state.tr.replaceWith(at, $start.after(), [
        nodes.rule.create(),
        nodes.paragraph.create(),
      ]);
      return tr.setSelection(TextSelection.create(tr.doc, at + 2));
    }),
    styleRule(/(^|[\s(])\*\*([^\s*](?:[^*]*[^\s*])?)\*\*$/, marks.strong),
    styleRule(/(^|[\s(])\*([^\s*](?:[^*]*[^\s*])?)\*$/, marks.emphasis),
    styleRule(/(^|[\s(])_([^\s_](?:[^_]*[^\s_])?)_$/, marks.emphasis),
    styleRule(/(^|[\s(])~~([^\s~](?:[^~]*[^\s~])?)~~$/, marks.delete),
    styleRule(/(^|[\s(])`([^`]+)`$/, marks.codeSpan),
  ],
});
