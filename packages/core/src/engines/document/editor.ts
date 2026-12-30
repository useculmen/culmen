import { closeHistory, history, redoDepth, undoDepth } from "prosemirror-history";
import { keydownHandler } from "prosemirror-keymap";
import { DOMSerializer, Fragment, Slice, type Node } from "prosemirror-model";
import {
  EditorState,
  Plugin,
  PluginKey,
  Selection,
  TextSelection,
  type Transaction,
} from "prosemirror-state";
import { isInTable, tableEditing } from "prosemirror-tables";
import { Decoration, DecorationSet, EditorView, type NodeView } from "prosemirror-view";
import type { EditorChange, TextEditorAdapter } from "@ui-sdk/core/trigger-menu";
import { changeFrom } from "../../controls.ts";
import type { ChangeDetails } from "../../change.ts";
import { htmlToMarkdown } from "../paste/index.ts";
import { compareBlocks, placeChange, type PlacedChange } from "./changes.ts";
import {
  blockKind,
  commandFor,
  documentInputRules,
  documentKeys,
  imageAt,
  isInQuote,
  isStyled,
  linkHref,
  listKind,
} from "./commands.ts";
import type {
  DocumentChange,
  DocumentChangeReason,
  DocumentComment,
  DocumentEditorHandle,
  DocumentEditorOptions,
  DocumentPerson,
  DocumentState,
} from "./contract.ts";
import {
  followComments,
  followOffer,
  noComments,
  passageToComment,
  setComments,
  type CommentsState,
  type OfferedPassage,
} from "./comments.ts";
import { drawPeople, offsetAt, positionAt } from "./people.ts";
import { moveOffset } from "../../text-edits.ts";
import { createDocumentFormat, type DocumentText } from "./format.ts";
import { documentSchema as schema, safeAddress } from "./schema.ts";

const { marks, nodes } = schema;

const changesKey = new PluginKey<{ changes: readonly DocumentChange[]; current: string | null }>(
  "culmen-document-changes",
);
const commentsKey = new PluginKey<CommentsState>("culmen-document-comments");
const peopleKey = new PluginKey<readonly DocumentPerson[]>("culmen-document-people");
const blurredKey = new PluginKey<boolean>("culmen-document-blurred");
const pressMeta = "culmen-press";
const givenMeta = "culmen-given";

const isHeldBlock = (node: Node | null) =>
  node !== null &&
  (node.type.spec.code || node.type === nodes["table"] || node.type === nodes.rule);

const tidy = new Plugin({
  appendTransaction: (transactions, _, state) => {
    if (!transactions.some(({ docChanged }) => docChanged)) return null;
    const { tr } = state;
    state.doc.descendants((node, at) => {
      if (node.type !== nodes["table"]) return !node.isTextblock;
      const aligns = node.firstChild!.children.map((cell) => cell.attrs["align"]);
      node.forEach((row, rowOffset, index) =>
        row.forEach((cell, cellOffset, column) => {
          const type = index === 0 ? nodes["table_header"]! : nodes["table_cell"]!;
          const align = aligns[column] ?? null;
          if (cell.type !== type || cell.attrs["align"] !== align)
            tr.setNodeMarkup(at + rowOffset + cellOffset + 2, type, { ...cell.attrs, align });
        }),
      );
      return false;
    });
    if (isHeldBlock(tr.doc.lastChild)) tr.insert(tr.doc.content.size, nodes.paragraph.create());
    return tr.docChanged ? tr : null;
  },
});

const taskView =
  (label: (checked: boolean) => string) =>
  (first: Node, view: EditorView, getPos: () => number | undefined): NodeView => {
    const item = document.createElement("li");
    if (first.attrs["checked"] === null) return { dom: item, contentDOM: item };
    const box = document.createElement("input");
    const content = document.createElement("div");
    let node = first;
    const show = () => {
      const checked = node.attrs["checked"] === true;
      box.checked = checked;
      box.setAttribute("aria-label", label(checked));
      item.dataset["checked"] = String(checked);
    };
    box.type = "checkbox";
    box.className = "culmen-checkbox__input";
    box.contentEditable = "false";
    box.addEventListener("mousedown", (event) => {
      if (!view.editable) event.preventDefault();
    });
    box.addEventListener("click", (event) => {
      const at = getPos();
      if (!view.editable || at === undefined) return event.preventDefault();
      const { tr } = view.state;
      tr.setNodeMarkup(at, null, { ...node.attrs, checked: box.checked });
      view.dispatch(tr.setMeta(pressMeta, { reason: "input-change", event }));
      show();
    });
    item.append(box, content);
    show();
    return {
      dom: item,
      contentDOM: content,
      update: (next) => {
        if (next.type !== node.type || next.attrs["checked"] === null) return false;
        node = next;
        show();
        return true;
      },
      stopEvent: (event) => event.target === box,
      ignoreMutation: (mutation) =>
        mutation.type !== "selection" && !content.contains(mutation.target),
    };
  };

const imageView =
  (resolve: (src: string) => string | null) =>
  (first: Node): NodeView => {
    const root = document.createElement("span");
    root.className = "culmen-document-editor__image";
    const show = ({ attrs: { src, alt } }: Node) => {
      const address = resolve(src);
      const label = () => {
        root.toggleAttribute("data-loaded", false);
        root.title = src;
        root.replaceChildren(alt || src);
      };
      if (address === null) return label();
      const image = document.createElement("img");
      image.alt = alt;
      image.addEventListener("error", label);
      image.src = address;
      root.removeAttribute("title");
      root.toggleAttribute("data-loaded", true);
      root.replaceChildren(image);
    };
    let node = first;
    show(node);
    return {
      dom: root,
      update: (next) => {
        if (next.type !== node.type) return false;
        if (next.attrs["src"] !== node.attrs["src"] || next.attrs["alt"] !== node.attrs["alt"])
          show(next);
        node = next;
        return true;
      },
      ignoreMutation: () => true,
    };
  };

const replaceContent = (tr: Transaction, from: number, to: number, next: Fragment) => {
  const old = tr.doc.slice(from, to).content;
  const start = old.findDiffStart(next);
  if (start === null) return tr;
  let { a, b } = old.findDiffEnd(next)!;
  const overlap = start - Math.min(a, b);
  if (overlap > 0) {
    a += overlap;
    b += overlap;
  }
  return tr.replace(from + start, from + a, nodes.doc.create(null, next).slice(start, b));
};

const sizeOf = (list: readonly Node[]) => list.reduce((sum, { nodeSize }) => sum + nodeSize, 0);

const replaceBlocks = (tr: Transaction, next: Node) => {
  const old = tr.doc.children;
  const shortest = Math.min(old.length, next.childCount);
  let start = 0;
  while (start < shortest && old[start]!.eq(next.child(start))) start += 1;
  let end = 0;
  while (end < shortest - start && old.at(-1 - end)!.eq(next.children.at(-1 - end)!)) end += 1;
  return tr.replaceWith(
    sizeOf(old.slice(0, start)),
    tr.doc.content.size - sizeOf(old.slice(old.length - end)),
    next.children.slice(start, next.childCount - end),
  );
};

const writtenSize = ({ content }: Node) => {
  let { size } = content;
  for (const child of content.content.toReversed()) {
    const written = child.isText
      ? child.text!.trimEnd().length
      : Number(child.type !== nodes.break);
    size -= child.nodeSize - written;
    if (written > 0) break;
  }
  return size;
};

const unwrittenAt = ({ empty, $head }: Selection) => {
  const { parent, depth, pos } = $head;
  if (!empty || parent.type.spec.code) return;
  const { size } = parent.content;
  const kept = writtenSize(parent);
  if ($head.parentOffset < size || (kept > 0 && kept === size)) return;
  if (kept > 0) return { content: parent.content.cut(kept), at: pos - size + kept };
  return parent.type === nodes.paragraph && depth > 1 && $head.index(-1) > 0
    ? { content: parent, at: Selection.near($head.doc.resolve($head.before()), -1).head }
    : undefined;
};

const heldSelection = new Plugin<boolean>({
  key: blurredKey,
  state: { init: () => false, apply: (tr, value) => tr.getMeta(blurredKey) ?? value },
  props: {
    decorations: (state) => {
      const { from, to, empty } = state.selection;
      return !empty && blurredKey.getState(state)
        ? DecorationSet.create(state.doc, [
            Decoration.inline(from, to, { class: "culmen-document-editor__selection" }),
          ])
        : null;
    },
    handleDOMEvents: {
      blur: (view) => view.dispatch(view.state.tr.setMeta(blurredKey, true)),
      focus: (view) => view.dispatch(view.state.tr.setMeta(blurredKey, false)),
    },
  },
});

const serializer = DOMSerializer.fromSchema(schema);

const addedElement = (node: Node, id: string, isCurrent: boolean): HTMLElement => {
  const made = serializer.serializeNode(node) as HTMLElement;
  const isPart = node.type === nodes.listItem || node.type === nodes["table_row"];
  const root = isPart ? made : document.createElement("ins");
  if (!isPart) root.append(made);
  root.dataset["added"] = "";
  root.contentEditable = "false";
  root.dataset["change"] = id;
  root.toggleAttribute("data-block", true);
  root.toggleAttribute("data-current", isCurrent);
  return root;
};

const addedText = (content: readonly Node[], id: string, isCurrent: boolean): HTMLElement => {
  const root = document.createElement("ins");
  root.dataset["added"] = "";
  root.contentEditable = "false";
  root.dataset["change"] = id;
  root.toggleAttribute("data-current", isCurrent);
  root.append(serializer.serializeFragment(Fragment.from(content as Node[])));
  return root;
};

const isEmptyDoc = (doc: Node) =>
  doc.childCount === 1 &&
  doc.firstChild!.type === nodes.paragraph &&
  doc.firstChild!.childCount === 0;

const imagesIn = (data: DataTransfer | null) =>
  [...(data?.files ?? [])].filter(({ type }) => type.startsWith("image/"));

const isWebAddress = (text: string) => /^https?:\/\/\S+$/i.test(text);

export const createDocumentEditor = (options: DocumentEditorOptions): DocumentEditorHandle => {
  const format = createDocumentFormat();
  const { shared } = options;
  let applying = shared();
  let readOnly = options.readOnly;
  let lastEvent: Event | undefined;
  let mayLeave = false;
  let waiting: string | undefined;
  let written: { doc: Node; source: string; text: DocumentText } | undefined;
  let placing:
    | { doc: Node; changes: readonly DocumentChange[]; placed: PlacedChange[] }
    | undefined;
  let drawn:
    | { placed: readonly PlacedChange[]; current: string | null; set: DecorationSet }
    | undefined;

  const sourceOf = (doc: Node) => {
    if (written?.doc !== doc) written = { doc, source: format.write(doc), text: format.text(doc) };
    return written;
  };

  const place = (state: EditorState) => {
    const { changes } = changesKey.getState(state)!;
    if (placing?.doc !== state.doc || placing.changes !== changes)
      placing = {
        doc: state.doc,
        changes,
        placed:
          changes.length === 0
            ? []
            : changes.flatMap(
                (change) =>
                  placeChange(state.doc, sourceOf(state.doc).text, change, format.readBlocks) ?? [],
              ),
      };
    return placing.placed;
  };

  const draw = (state: EditorState) => {
    const placed = place(state);
    const { current } = changesKey.getState(state)!;
    if (drawn?.placed === placed && drawn.current === current) return drawn.set;
    const decorations = placed.flatMap(({ id, from, to, nodes: next }) => {
      const isCurrent = id === current;
      const removed = {
        "data-removed": "",
        "data-change": id,
        ...(isCurrent ? { "data-current": "" } : {}),
      };
      const old = state.doc.slice(from, to).content.content;
      return compareBlocks(old, next, from).flatMap((mark, index) => {
        if (mark.kind === "removed")
          return mark.isBlock
            ? [
                Decoration.inline(mark.from, mark.to, { nodeName: "del", ...removed }),
                Decoration.node(mark.from, mark.to, { ...removed, "data-block": "" }),
              ]
            : [Decoration.inline(mark.from, mark.to, { nodeName: "del", ...removed })];
        const isBlock = mark.isBlock;
        return mark.nodes.length === 0
          ? []
          : [
              Decoration.widget(
                mark.at,
                () =>
                  isBlock
                    ? addedElement(mark.nodes[0]!, id, isCurrent)
                    : addedText(mark.nodes, id, isCurrent),
                {
                  side: 1,
                  marks: [],
                  ignoreSelection: true,
                  key: `${id}:${index}:${isCurrent}:${JSON.stringify(mark.nodes.map((node) => node.toJSON()))}`,
                },
              ),
            ];
      });
    });
    drawn = { placed, current, set: DecorationSet.create(state.doc, decorations) };
    return drawn.set;
  };

  let marked: { doc: Node; comments: CommentsState; set: DecorationSet } | undefined;
  const mark = (state: EditorState) => {
    const comments = commentsKey.getState(state)!;
    if (marked?.doc !== state.doc || marked.comments !== comments) {
      const decorations = [...comments.places].map(([id, { from, to }]) =>
        Decoration.inline(from, to, {
          nodeName: "mark",
          "aria-roledescription": options.commentLabel(),
          "data-comment": id,
          ...(id === comments.current ? { "data-current": "" } : {}),
        }),
      );
      marked = { doc: state.doc, comments, set: DecorationSet.create(state.doc, decorations) };
    }
    return marked.set;
  };
  let others: { people: readonly DocumentPerson[]; set: DecorationSet } | undefined;
  const drawOthers = (state: EditorState) => {
    const people = peopleKey.getState(state)!;
    if (others?.people !== people)
      others = {
        people,
        set: DecorationSet.create(
          state.doc,
          drawPeople(state.doc, sourceOf(state.doc).text, people),
        ),
      };
    return others.set;
  };
  let hasMoved = false;
  let hadFocus = false;
  let given: readonly DocumentComment[] = [];
  let givenValue = options.value;
  let isSetting = false;
  let offer: OfferedPassage | undefined;
  const tellComments = (before: readonly DocumentComment[]) => {
    if (isSetting) return;
    const { comments } = commentsKey.getState(view.state)!;
    if (comments !== before) options.onCommentsChange(comments);
  };

  const stateOf = (state: EditorState): DocumentState => ({
    styles: {
      strong: isStyled(state, marks.strong),
      emphasis: isStyled(state, marks.emphasis),
      delete: isStyled(state, marks.delete),
      codeSpan: isStyled(state, marks.codeSpan),
    },
    block: blockKind(state),
    list: listKind(state),
    isQuote: isInQuote(state),
    isTable: isInTable(state),
    link: linkHref(state),
    image: imageAt(state),
    canUndo: shared()?.canUndo() ?? undoDepth(state) > 0,
    canRedo: shared()?.canRedo() ?? redoDepth(state) > 0,
    isEmpty: isEmptyDoc(state.doc),
    canComment: passageToComment(state) !== null,
    placed: place(state)
      .toSorted((a, b) => a.from - b.from)
      .map(({ id }) => id),
  });

  const detailsOf = (tr: Transaction): ChangeDetails<DocumentChangeReason> => {
    const press = tr.getMeta(pressMeta) as
      | { reason: DocumentChangeReason; event?: Event }
      | undefined;
    const kind = tr.getMeta("uiEvent") as "paste" | "cut" | "drop" | undefined;
    return changeFrom(press?.reason ?? kind ?? "input-change", press ? press.event : lastEvent);
  };

  const listeners = new Set<(change: EditorChange) => void>();
  let unheard: EditorChange | undefined;
  const tell = (change: EditorChange) => {
    unheard = listeners.size === 0 && change.type === "input" && change.user ? change : undefined;
    for (const listener of listeners) listener(change);
  };
  const tellEdit = (before: Node, after: Node, user: boolean) => {
    const start = before.content.findDiffStart(after.content);
    if (start === null) return;
    const { a, b } = before.content.findDiffEnd(after.content)!;
    const overlap = Math.max(0, start - Math.min(a, b));
    tell({
      type: "input",
      inserted: after.textBetween(start, b + overlap, "\n", "\uFFFC"),
      range: { start, end: a + overlap },
      user,
    });
  };

  let accepting: ((details: ChangeDetails<DocumentChangeReason>) => void) | undefined;

  const dispatch = (tr: Transaction) => {
    const before = view.state;
    const next = before.apply(tr);
    if (next.doc !== before.doc) {
      const adopt = tr.getMeta(givenMeta) as ((doc: Node) => void) | undefined;
      const old = sourceOf(before.doc).source;
      if (adopt) adopt(next.doc);
      else format.follow(before.doc, next.doc);
      const { source } = sourceOf(next.doc);
      if (!adopt && (source !== old || accepting)) {
        const details = detailsOf(tr);
        if (source !== old) options.onChange(source, details, old);
        if (!details.canceled) accepting?.(details);
        if (details.canceled) {
          view.updateState(before);
          return;
        }
      }
    }
    hasMoved ||= tr.getMeta(givenMeta) !== undefined;
    if (others) others.set = others.set.map(tr.mapping, next.doc);
    view.updateState(next);
    offer &&= followOffer(offer, tr);
    options.onState(stateOf(next));
    if (next.doc !== before.doc) tellComments(commentsKey.getState(before)!.comments);
    if (next.doc !== before.doc)
      tellEdit(before.doc, next.doc, !tr.getMeta(givenMeta) && !tr.getMeta(pressMeta));
    else if (!next.selection.eq(before.selection)) tell({ type: "selection" });
  };

  const replay = (command: "undo" | "redo") => () => {
    const text = shared();
    if (!text) return false;
    if (!readOnly) text[command]();
    return true;
  };
  const undoKeys = keydownHandler({
    "Mod-z": replay("undo"),
    "Shift-Mod-z": replay("redo"),
    "Mod-y": replay("redo"),
  });
  const keys = keydownHandler({
    ...documentKeys,
    "Mod-k": () => {
      options.onLink();
      return true;
    },
    "Alt-F10": () => options.onLeave(),
    "Mod-Alt-m": () => options.onCommentKey(lastEvent),
  });

  const readDocument = (source: string) => {
    const doc = format.read(source);
    return isHeldBlock(doc.lastChild)
      ? doc.copy(doc.content.addToEnd(nodes.paragraph.create()))
      : doc;
  };

  const give = (tr: Transaction, adopt: (doc: Node) => void) => {
    written = undefined;
    placing = undefined;
    if (tr.docChanged) view.dispatch(tr.setMeta(givenMeta, adopt).setMeta("addToHistory", false));
    else adopt(tr.doc);
  };
  const placeOf = (isOther: boolean) => {
    const { doc, selection, storedMarks } = view.state;
    if (!(selection instanceof TextSelection)) return;
    const { text } = sourceOf(doc);
    const index = selection.$head.index(0);
    const unwritten = isOther ? undefined : unwrittenAt(selection);
    const offsets = [selection.anchor, selection.head].map((own) => {
      const at = unwritten?.at ?? own;
      const offset = offsetAt(text, at);
      const $shown = doc.resolve(Math.min(positionAt(text, offset), doc.content.size));
      return $shown.sameParent(doc.resolve(at)) ? offset : undefined;
    });
    const part = isOther ? undefined : text.parts[index];
    return { text, index, part, selection, storedMarks, unwritten, offsets };
  };
  type Held = NonNullable<ReturnType<typeof placeOf>>;
  const unwrittenBlock = ({ text, part }: Held) => {
    if (!part) return;
    const own = text.source.slice(part.from, part.to);
    const [reading, ...rest] = format.readBlocks(own);
    return rest.length > 0 || reading?.eq(part.node) ? undefined : { ...part, reading };
  };
  const readAround = (held: Held | undefined, source: string): { read: Node; at?: number } => {
    const block = held && unwrittenBlock(held);
    const read = readDocument(source);
    if (!block) return { read };
    const { text, index } = held;
    const { source: next, parts } = format.text(read);
    const moved = (offset: number) => moveOffset(offset, text.source, next);
    if (!block.reading) {
      const before = text.parts.slice(0, index).findLast(({ from, to }) => from < to);
      const end = before ? Math.min(moved(before.to), moved(before.to - 1) + 1) : 0;
      const at = parts.findLastIndex(({ from }) => from < end) + 1;
      return read.maybeChild(at)?.childCount === 0
        ? { read, at }
        : { read: read.copy(Fragment.from(read.children.toSpliced(at, 0, block.node))), at };
    }
    const from = moved(block.from);
    const at = parts.findIndex((part) => part.from === from && part.node.eq(block.reading!));
    return at === -1 ? { read } : { read: format.withBlock(read, at, block.node), at };
  };
  const putBack = (held: Held, next: string, kept: number | undefined) => {
    const { doc, selection, tr } = view.state;
    const { source, text } = sourceOf(doc);
    if (source !== next || !(selection instanceof TextSelection)) return;
    const { unwritten, storedMarks } = held;
    const blockStart = held.selection.$head.before(1);
    const blockEnd = held.selection.$head.after(1);
    const start = kept === undefined ? 0 : sizeOf(doc.children.slice(0, kept));
    const isShown = unwritten && held.selection.$head.parent.eq(selection.$head.parent);
    const [anchor, head] = held.offsets.map((offset, index) => {
      const before = index ? held.selection.head : held.selection.anchor;
      if (kept !== undefined && before > blockStart && before < blockEnd)
        return start + before - blockStart;
      const mapped = index ? selection.head : selection.anchor;
      if (offset === undefined || isShown) return mapped;
      const moved = (from: number) => moveOffset(from, held.text.source, text.source);
      const isStart = !held.selection.empty && before === held.selection.from;
      const at = positionAt(
        text,
        isStart ? Math.max(moved(offset), moved(offset + 1) - 1) : moved(offset),
      );
      return at <= doc.content.size && doc.resolve(at).parent.inlineContent ? at : mapped;
    }) as [number, number];
    if (unwritten && !isShown && kept === undefined) {
      const $head = doc.resolve(head);
      const { content } = unwritten;
      if (content instanceof Fragment) {
        const isAtEnd = $head.parentOffset === $head.parent.content.size;
        if (isAtEnd && writtenSize($head.parent) === $head.parentOffset) {
          tr.insert(head, content);
          tr.setSelection(TextSelection.create(tr.doc, head + content.size));
        }
      } else {
        tr.insert($head.after(), content);
        tr.setSelection(TextSelection.create(tr.doc, $head.after() + 1 + content.content.size));
      }
    }
    if (!tr.docChanged && (anchor !== selection.anchor || head !== selection.head))
      tr.setSelection(TextSelection.create(doc, anchor, head));
    if (tr.docChanged) give(tr, (shown) => format.follow(doc, shown));
    else if (tr.selectionSet) view.dispatch(tr);
    if (storedMarks && view.state.selection.empty)
      view.dispatch(view.state.tr.setStoredMarks(storedMarks));
  };
  let latest: { source: string; doc: Node } | undefined;
  const apply = (source: string) => {
    const { doc } = view.state;
    if (source === sourceOf(doc).source) return;
    if (latest?.source === source && latest.doc === doc) return;
    const held = placeOf(!applying || applying !== shared());
    let kept: number | undefined;
    applying = shared();
    const change = format.update(sourceOf(doc).text, source);
    const isAround =
      change && held?.part && change.from <= held.part.at && held.part.at < change.to;
    if (change && !(isAround && unwrittenBlock(held))) {
      const tr = replaceContent(
        view.state.tr,
        change.from,
        change.to,
        Fragment.from(change.nodes as Node[]),
      );
      give(tr, change.adopt);
    }
    if (sourceOf(view.state.doc).source !== source) {
      const { read, at } = readAround(held, source);
      kept = at;
      const { size } = view.state.doc.content;
      const tr = replaceContent(view.state.tr, 0, size, read.content);
      give(tr.doc.eq(read) ? tr : replaceBlocks(view.state.tr, read), (shown) =>
        format.adopt(read, shown),
      );
    }
    if (held) putBack(held, source, kept);
    latest = { source, doc: view.state.doc };
  };

  const applyWaiting = () => {
    if (waiting === undefined) return;
    const next = waiting;
    waiting = undefined;
    apply(next);
  };

  const startDoc = readDocument(options.value);

  let view: EditorView = new EditorView(
    { mount: options.field },
    {
      state: EditorState.create({
        doc: startDoc,
        plugins: [
          documentInputRules,
          new Plugin({
            props: {
              handleKeyDown: (editor, event) => {
                if (event.key === "Tab" && mayLeave) {
                  mayLeave = false;
                  return false;
                }
                mayLeave = event.key === "Escape" || (mayLeave && event.key === "Shift");
                return undoKeys(editor, event) || keys(editor, event);
              },
              handleDOMEvents: {
                beforeinput: (_, event) => {
                  const command =
                    event.inputType === "historyUndo"
                      ? "undo"
                      : event.inputType === "historyRedo"
                        ? "redo"
                        : null;
                  if (!command || !replay(command)()) return false;
                  event.preventDefault();
                  return true;
                },
              },
            },
          }),
          tableEditing(),
          history(),
          tidy,
          heldSelection,
          new Plugin({
            key: peopleKey,
            state: {
              init: () => [],
              apply: (tr, value) => tr.getMeta(peopleKey) ?? value,
            },
            props: { decorations: drawOthers },
          }),
          new Plugin({
            key: changesKey,
            state: {
              init: () => ({ changes: [], current: null }),
              apply: (tr, value) => tr.getMeta(changesKey) ?? value,
            },
            props: { decorations: draw },
          }),
          new Plugin({
            key: commentsKey,
            state: {
              init: () => noComments,
              apply: (tr, value) => followComments(tr.getMeta(commentsKey) ?? value, tr),
            },
            props: { decorations: mark },
          }),
        ],
      }),
      editable: () => !readOnly,
      attributes: (state) => (isEmptyDoc(state.doc) ? { "data-empty": "" } : {}) as {},
      nodeViews: {
        listItem: taskView(options.taskLabel),
        image: imageView(options.resolveImage),
      },
      dispatchTransaction: (tr) => dispatch(tr),
      clipboardTextParser: (pasted, $context, isPlain) => {
        if (isPlain || $context.parent.type.spec.code) return null as unknown as Slice;
        const read = Fragment.from(format.readBlocks(pasted) as Node[]);
        return read.childCount === 1 && read.firstChild!.type === nodes.paragraph
          ? Slice.maxOpen(read)
          : new Slice(read, 0, 0);
      },
      clipboardTextSerializer: ({ content }) => {
        const only = content.childCount === 1 ? content.firstChild! : null;
        if (content.firstChild?.isInline || only?.isTextblock)
          return content.textBetween(0, content.size, "\n", (leaf) =>
            leaf.type === nodes.break ? "\n" : (leaf.attrs["label"] ?? leaf.attrs["alt"] ?? ""),
          );
        return content.content.every((node) => node.type.isInGroup("block"))
          ? format.writeBlocks(content.content)
          : content.textBetween(0, content.size, "\n");
      },
      handleDOMEvents: {
        compositionstart: () => tell({ type: "compositionstart" }),
        compositionend: () => void setTimeout(() => tell({ type: "compositionend" })),
      },
      handleDrop: (editor, event) => {
        if (editor.dragging || !event.dataTransfer?.types.includes("Files")) return false;
        const images = imagesIn(event.dataTransfer);
        const at = editor.posAtCoords({ left: event.clientX, top: event.clientY });
        if (images.length === 0 || !at) return true;
        const { tr } = editor.state;
        editor.dispatch(tr.setSelection(Selection.near(tr.doc.resolve(at.pos))));
        options.onImages(images);
        return true;
      },
      handleDoubleClickOn: (_, __, node) => {
        if (node.type !== nodes.image || readOnly) return false;
        options.onImagePress();
        return true;
      },
      handlePaste: (editor, event) => {
        const images = imagesIn(event.clipboardData);
        const pasted = event.clipboardData?.getData("text/plain").trim() ?? "";
        if (pasted === "" && images.length > 0 && options.onImages(images)) return true;
        const html = event.clipboardData?.getData("text/html") ?? "";
        if (/mso-list:/i.test(html) && !editor.state.selection.$from.parent.type.spec.code) {
          const read = Fragment.from(format.readBlocks(htmlToMarkdown(html)) as Node[]);
          const { tr } = editor.state;
          tr.replaceSelection(new Slice(read, 0, 0)).scrollIntoView();
          editor.dispatch(tr.setMeta("uiEvent", "paste"));
          return true;
        }
        const { empty, $from, $to } = editor.state.selection;
        if (empty || !isWebAddress(pasted) || !$from.sameParent($to)) return false;
        return commandFor({ type: "link", href: pasted })(editor.state, (tr) =>
          editor.dispatch(tr.setMeta("uiEvent", "paste")),
        );
      },
      handleClick: (_, __, event) => {
        const target = event.target instanceof Element ? event.target : null;
        const id = target?.closest<HTMLElement>("[data-change]")?.dataset["change"];
        if (id !== undefined) options.onChangePress(id, event);
        const comment = target?.closest<HTMLElement>("[data-comment]")?.dataset["comment"];
        if (comment !== undefined) options.onCommentPress(comment, event);
        const href = target?.closest("a[href]")?.getAttribute("href");
        const address = href ? safeAddress(href) : null;
        if (!address || !(event.ctrlKey || event.metaKey || readOnly)) return false;
        window.open(address, "_blank", "noopener,noreferrer");
        return true;
      },
    },
  );

  const listen = () => {
    const listening = new AbortController();
    for (const type of ["keydown", "beforeinput", "paste", "cut", "drop", "pointerdown"])
      view.dom.addEventListener(type, (event) => (lastEvent = event), {
        capture: true,
        signal: listening.signal,
      });
    view.dom.addEventListener(
      "compositionend",
      () =>
        setTimeout(() => {
          if (!view.isDestroyed) applyWaiting();
        }),
      { signal: listening.signal },
    );
    return listening;
  };
  let listening = listen();

  const press = (reason: DocumentChangeReason, event: Event | undefined) => (tr: Transaction) =>
    view.dispatch(tr.setMeta(pressMeta, { reason, event }));

  options.onState(stateOf(view.state));

  const editor: TextEditorAdapter = {
    get element() {
      return view.isDestroyed ? undefined : view.dom;
    },
    textBefore: (length) => {
      const { empty, $from } = view.state.selection;
      if (!empty || !$from.parent.isTextblock || $from.parent.type.spec.code) return null;
      const all = `\n${$from.parent.textBetween(0, $from.parentOffset, "\n", "\uFFFC")}`;
      const text = all.slice(-length);
      return { text, offset: $from.pos - text.length };
    },
    selection: () => {
      const { from, to } = view.state.selection;
      return view.hasFocus() ? { start: from, end: to } : null;
    },
    rectAt: (offset) => {
      const { left, top, bottom } = view.coordsAtPos(Math.min(offset, view.state.doc.content.size));
      return { x: left, y: top, width: 0, height: bottom - top };
    },
    replace: ({ start, end }, content) => {
      const { tr } = view.state;
      tr.insertText(typeof content === "string" ? content : content.label, start, end);
      press("input-change", undefined)(tr.scrollIntoView());
    },
    subscribe: (listener) => {
      listeners.add(listener);
      queueMicrotask(() => {
        if (unheard) tell(unheard);
      });
      return () => listeners.delete(listener);
    },
    composing: () => view.composing,
  };

  return {
    value: () => sourceOf(view.state.doc).source,
    setContent: (value, comments, currentComment) => {
      const { doc } = view.state;
      const before = commentsKey.getState(view.state)!.comments;
      isSetting = true;
      if (shared() || value !== givenValue) {
        givenValue = value;
        waiting = view.composing ? value : undefined;
        if (waiting === undefined) apply(value);
      }
      isSetting = false;
      const state = commentsKey.getState(view.state)!;
      const isNew = comments !== given;
      given = comments;
      if (isNew || state.current !== currentComment) {
        const next = setComments(
          state,
          view.state.doc,
          isNew ? comments : state.comments,
          currentComment,
          offer,
          view.state.doc !== doc,
        );
        view.dispatch(view.state.tr.setMeta(commentsKey, next));
      }
      tellComments(isNew ? comments : before);
    },
    setPeople: (people) => {
      if (peopleKey.getState(view.state) === people && (!hasMoved || people.length === 0)) return;
      hasMoved = false;
      others = undefined;
      view.dispatch(view.state.tr.setMeta(peopleKey, people));
    },
    place: () => {
      hadFocus ||= view.hasFocus();
      if (!hadFocus) return null;
      const { text } = sourceOf(view.state.doc);
      const { anchor, head } = view.state.selection;
      return { anchor: offsetAt(text, anchor), head: offsetAt(text, head) };
    },
    refresh: () => options.onState(stateOf(view.state)),
    setReadOnly: (next) => {
      readOnly = next;
      view.setProps({});
    },
    setChanges: (changes, current) => {
      const old = changesKey.getState(view.state)!;
      if (old.changes === changes && old.current === current) return;
      view.dispatch(view.state.tr.setMeta(changesKey, { changes, current }));
    },
    run: (command, event) =>
      ((command.type === "undo" || command.type === "redo") && replay(command.type)()) ||
      commandFor(command)(view.state, press("format-press", event), view),
    runInstead: ({ start, end }, command, event) => {
      const tr = closeHistory(view.state.tr).delete(start, end);
      if (command)
        commandFor(command)(
          EditorState.create({ doc: tr.doc, selection: tr.selection }),
          (next) => {
            for (const step of next.steps) tr.step(step);
            tr.setSelection(Selection.fromJSON(tr.doc, next.selection.toJSON()));
          },
        );
      press("format-press", event)(tr.scrollIntoView());
    },
    editor,
    can: (command) => !readOnly && commandFor(command)(view.state, undefined, view),
    insert: (markdown, event) => {
      if (readOnly) return false;
      const read = Fragment.from(format.readBlocks(markdown) as Node[]);
      const isText = read.childCount === 1 && read.firstChild!.type === nodes.paragraph;
      const slice = isText ? Slice.maxOpen(read) : new Slice(read, 0, 0);
      press("input-change", event)(view.state.tr.replaceSelection(slice).scrollIntoView());
      return true;
    },
    keep: (ids, event, accept) => {
      const { changes } = changesKey.getState(view.state)!;
      const tr = closeHistory(view.state.tr);
      const applied: string[] = [];
      for (const change of changes.filter(({ id }) => ids.includes(id))) {
        const placed = placeChange(tr.doc, format.text(tr.doc), change, format.readBlocks);
        if (!placed) continue;
        applied.push(change.id);
        const before = tr.doc;
        if (placed.nodes.length === 0 && placed.from === 0 && placed.to === tr.doc.content.size)
          tr.replaceWith(placed.from, placed.to, nodes.paragraph.create());
        else replaceContent(tr, placed.from, placed.to, Fragment.from(placed.nodes as Node[]));
        format.follow(before, tr.doc);
      }
      if (applied.length === 0) return false;
      let isKept = false;
      accepting = (details) => {
        accept(applied, details);
        isKept = !details.canceled;
      };
      if (tr.docChanged) press("keep-press", event)(tr);
      else accepting(changeFrom("keep-press", event));
      accepting = undefined;
      return isKept;
    },
    showChange: (id) => {
      const [first] = view.dom.querySelectorAll(`[data-change="${CSS.escape(id)}"]`);
      first?.scrollIntoView({ block: "nearest" });
    },
    passage: () => {
      offer = passageToComment(view.state) ?? undefined;
      return offer?.passage ?? null;
    },
    focus: () => view.focus(),
    destroy: () => {
      listening.abort();
      view.destroy();
    },
    restore: () => {
      if (!view.isDestroyed) return;
      view = new EditorView({ mount: options.field }, view.props);
      listening = listen();
      applyWaiting();
    },
  };
};
