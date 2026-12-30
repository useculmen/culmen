import { expect, test } from "vitest";
import * as Y from "yjs";
import { yjsText } from "../../adapters/yjs.ts";
import { documentEditorMessages } from "../../messages/document-editor.ts";
import { translateGroup } from "../../translate.ts";
import { createDocumentSession } from "../document-session/index.ts";
import type { DocumentCommand } from "./contract.ts";
import { createDocumentFormat } from "./format.ts";

const start = [
  "# Launch plan",
  "The team ships the *first* build on Tuesday and tells **every customer** by email.",
  "Second thoughts\n===============",
  "* pack the boxes\n* call the printer\n* book the room",
  "- [ ] write notes\n- [x] send invites",
  "1. open doors\n2. greet guests",
  "| Name  | Cost |\n|:------|-----:|\n| Paper | 10   |\n| Glue  | 20   |",
  "> Quoted words stay here",
  "```js\nlet total = 1;\nrun(total);\n```",
  "Last words go here.\n",
].join("\n\n");

const passage = Array.from({ length: 14 }, (_, index) => `A${index}a`);

const commands: readonly DocumentCommand[] = [
  { type: "style", style: "strong" },
  { type: "style", style: "emphasis" },
  { type: "style", style: "codeSpan" },
  { type: "block", block: "heading1" },
  { type: "block", block: "paragraph" },
  { type: "list", list: "bullet" },
  { type: "list", list: "task" },
  { type: "quote" },
  { type: "row" },
  { type: "column" },
];

const chance = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let mixed = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
  return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
};
const wait = () => new Promise((done) => setTimeout(done, 0));

const openCopy = (clientID: number, first: Uint8Array) => {
  const doc = new Y.Doc();
  doc.clientID = clientID;
  Y.applyUpdate(doc, first, "network");
  const outbox: Uint8Array[] = [];
  doc.on("update", (update: Uint8Array, origin: unknown) => {
    if (origin !== "network") outbox.push(update);
  });
  return { doc, outbox, shared: yjsText(doc.getText("text"), { groupWithin: 0 }) };
};
type Copy = ReturnType<typeof openCopy>;

const openPerson = async (copy: Copy, letter: string) => {
  const { shared } = copy;
  const root = document.createElement("div");
  const field = document.createElement("div");
  field.className = "culmen-document-editor__field";
  field.style.whiteSpace = "break-spaces";
  root.append(field);
  document.body.append(root);
  const session = createDocumentSession({
    options: () => ({ shared }),
    t: translateGroup(documentEditorMessages),
  });
  session.attach(root);
  session.load();
  while (!session.read().isLoaded) await wait();
  const unmount = session.mount(field)!;
  const editor = session.read().handle!;
  return {
    shared,
    letter,
    field,
    editor,
    typed: [] as string[],
    close: () => {
      unmount();
      root.remove();
    },
  };
};
type Person = Awaited<ReturnType<typeof openPerson>>;

const wordsIn = (field: HTMLElement) => {
  const walker = document.createTreeWalker(field, NodeFilter.SHOW_TEXT);
  const words: { node: Text; from: number; to: number }[] = [];
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    for (const { 0: word, index } of node.data.matchAll(/\b[A-Za-z]{3,}\b/g))
      words.push({ node, from: index, to: index + word.length });
  }
  return words;
};

const pressKey = (field: HTMLElement, key: string, keyCode: number, shiftKey = false) =>
  field.dispatchEvent(
    new KeyboardEvent("keydown", {
      key,
      code: key,
      keyCode,
      shiftKey,
      bubbles: true,
      cancelable: true,
    }),
  );

const act = async (
  person: Person,
  step: number,
  pick: <T>(list: readonly T[]) => T,
  hear: () => Promise<void>,
) => {
  const { field, editor, letter, typed } = person;
  editor.focus();
  await wait();
  const { node, from, to } = pick(wordsIn(field));
  const select = (first: number, last: number) => {
    getSelection()!.setBaseAndExtent(node, first, node, last);
    document.dispatchEvent(new Event("selectionchange"));
  };
  const kind = pick([
    "type",
    "type",
    "type",
    "format",
    "format",
    "delete",
    "enter",
    "line",
    "line",
  ]);
  const word = `${letter}${step}${letter.toLowerCase()}`;
  if (kind === "line") {
    select(node.length, node.length);
    pressKey(field, "Enter", 13, pick([true, false]));
    await hear();
    document.execCommand("insertText", false, word);
    await wait();
    typed.push(word);
  } else if (kind === "type") {
    const at = pick([from, to]);
    select(at, at);
    document.execCommand("insertText", false, word);
    await wait();
    typed.push(word);
  } else if (kind === "format") {
    select(from, to);
    editor.run(pick(commands));
  } else if (kind === "enter") {
    select(from, from);
    pressKey(field, "Enter", 13);
  } else {
    select(from, to);
    pressKey(field, "Backspace", 8);
  }
};

const countOf = (text: string, word: string) => text.split(word).length - 1;

test.each(Array.from({ length: 30 }, (_, index) => index + 1))(
  "two people and an agent keep all their words, in order %i",
  async (seed) => {
    const next = chance(seed);
    const pick = <T>(list: readonly T[]) => list[Math.floor(next() * list.length)]!;
    const first = new Y.Doc();
    first.clientID = 1;
    first.getText("text").insert(0, start);
    const copies = [2, 3, 4].map((id) => openCopy(id, Y.encodeStateAsUpdate(first)));
    const ann = await openPerson(copies[0]!, "Q");
    const ben = await openPerson(copies[1]!, "Z");
    const agent = copies[2]!.shared;
    const deliver = (from: Copy, count: number) => {
      for (const update of from.outbox.splice(0, count))
        for (const copy of copies) if (copy !== from) Y.applyUpdate(copy.doc, update, "network");
    };
    const meet = async () => {
      await wait();
      for (const copy of copies) deliver(copy, Infinity);
      await wait();
      const text = agent.read();
      for (const { shared, editor } of [ann, ben]) {
        expect(shared.read()).toBe(text);
        expect(editor.value()).toBe(text);
      }
      const format = createDocumentFormat();
      expect(format.write(format.read(text))).toBe(text);
      return text;
    };

    const said: string[] = [...passage];
    let place = agent.placeAt(start.indexOf(" and tells"));
    for (const [step, word] of passage.entries()) {
      const at = agent.offsetOf(place)!;
      const text = agent.read();
      agent.write(`${text.slice(0, at)} ${word}${text.slice(at)}`, {
        by: { kind: "agent", id: "planner" },
      });
      place = agent.placeAt(at + word.length + 1);
      await act(pick([ann, ben]), step, pick, async () => {
        await wait();
        const spot = agent.offsetOf(place)!;
        const now = agent.read();
        said.push(`L${step}l`);
        agent.write(`${now.slice(0, spot)} L${step}l${now.slice(spot)}`, {
          by: { kind: "agent", id: "planner" },
        });
        place = agent.placeAt(spot + `L${step}l`.length + 1);
        deliver(copies[2]!, Infinity);
        await wait();
      });
      for (const copy of copies) deliver(copy, Math.floor(next() * 4));
    }
    const written = await meet();
    for (const word of [...ann.typed, ...ben.typed, ...said])
      expect([word, countOf(written, word)]).toEqual([word, 1]);

    while (ann.shared.canUndo()) ann.editor.run({ type: "undo" });
    const left = await meet();
    for (const word of ann.typed) expect([word, countOf(left, word)]).toEqual([word, 0]);
    for (const word of [...ben.typed, ...said])
      expect([word, countOf(left, word)]).toEqual([word, 1]);
    ann.close();
    ben.close();
  },
);
