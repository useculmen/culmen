import type { RunRow, RunTimelineRow } from "@culmen/core";
import type { ReactNode } from "react";
import { afterEach, beforeEach, expect, test } from "vitest";
import { Conversation } from "./conversation/conversation.tsx";
import { Markdown } from "./markdown/markdown.tsx";
import { MessageFeed } from "./message-feed/message-feed.tsx";
import { Message } from "./message/message.tsx";
import { PromptInput } from "./prompt-input/prompt-input.tsx";
import { RunTimeline } from "./run-timeline/run-timeline.tsx";
import { RunTree } from "./run-tree/run-tree.tsx";
import { componentsDrawn, settle } from "./story-support/drawn.ts";
import { mountWith } from "./story-support/mount.tsx";
import { Root as Tree } from "./tree/tree.tsx";
import type { TreeItemData } from "./tree/types.ts";
import "@culmen/css/conversation.css";
import "@culmen/css/message-feed.css";
import "@culmen/css/message.css";
import "@culmen/tokens/theme.css";

let host: HTMLElement;
let dispose: (() => void) | undefined;

beforeEach(() => {
  host = document.body.appendChild(document.createElement("div"));
  host.className = "culmen";
  host.style.cssText = "display: grid; block-size: 30rem";
});

afterEach(() => {
  dispose?.();
  host.remove();
});

const isQuiet = async () => (await componentsDrawn(() => {})).length === 0;

const show = async <T,>(first: T, view: (given: T) => ReactNode) => {
  const shown = mountWith(first, view, host);
  dispose = shown.dispose;
  await settle();
  await expect.poll(isQuiet).toBe(true);
  return (next: T) => componentsDrawn(() => shown.set(next));
};

const timesDrawn = (drawn: string[], ...names: string[]) =>
  names.map((name) => drawn.filter((each) => each === name).length);

const ten = Array.from({ length: 10 }, (_, index) => index);

const treeItems = (first: string): TreeItemData[] =>
  ten.map((group) => ({
    value: `${group}`,
    label: `Folder ${group}`,
    children: ten.map((leaf) => ({
      value: `${group}-${leaf}`,
      label: group + leaf === 0 ? first : `File ${leaf}`,
    })),
  }));

const runs = (first: RunRow["status"]) =>
  ten.map((group) => ({
    id: `${group}`,
    title: `Run ${group}`,
    kind: "run" as const,
    status: "running" as const,
    start: group,
    spans: [{ start: group, status: "running" as const }],
    children: ten.map((step) => ({
      id: `${group}-${step}`,
      title: `Step ${step}`,
      kind: "run" as const,
      status: group + step === 0 ? first : ("done" as const),
      start: group,
      spans: [{ start: group, end: group + 5, status: "done" as const }],
    })),
  })) satisfies (RunRow & RunTimelineRow)[];

const messages = Array.from({ length: 200 }, (_, index) => ({
  id: `${index}`,
  text: `Message ${index}`,
}));

test("Tree draws only its root for equal items and a new callback", async () => {
  const set = await show({ items: treeItems("Plan") }, ({ items }) => (
    <Tree aria-label="Files" items={items} defaultExpanded={["0"]} onValueChange={() => {}} />
  ));
  const drawn = await set({ items: treeItems("Plan") });
  expect(timesDrawn(drawn, "Root", "Tree", "TreeItem", "Item")).toEqual([1, 0, 0, 0]);
});

test("Tree draws the item that changed and the folder around it", async () => {
  const set = await show(treeItems("Plan"), (items) => (
    <Tree aria-label="Files" items={items} defaultExpanded={["0"]} />
  ));
  expect(timesDrawn(await set(treeItems("Notes")), "Item")).toEqual([2]);
});

test("RunTree draws the run that changed and the group around it", async () => {
  const set = await show(runs("running"), (items) => <RunTree items={items} />);
  expect(timesDrawn(await set(runs("done")), "Tree", "TreeItem")).toEqual([0, 11]);
});

test("RunTimeline draws the row that changed", async () => {
  const set = await show(runs("running"), (items) => (
    <RunTimeline items={items} defaultExpanded={["0"]} onValueChange={() => {}} />
  ));
  expect(timesDrawn(await set(runs("done")), "Waterfall", "WaterfallRow")).toEqual([0, 1]);
});

test("RunTimeline draws only the rows still running as time passes", async () => {
  const items = runs("done");
  const set = await show(20, (end) => (
    <RunTimeline items={items} end={end} defaultExpanded={["0"]} />
  ));
  expect(timesDrawn(await set(21), "Waterfall", "WaterfallRow")).toEqual([0, 10]);
});

test("Markdown draws the block that a word streams into", async () => {
  const text = messages.map((message) => message.text).join("\n\n");
  const set = await show(text, (children) => <Markdown streaming>{children}</Markdown>);
  expect(timesDrawn(await set(`${text} more`), "Block")).toEqual([1]);
});

test("Conversation draws no text of the messages above the one that streams", async () => {
  const set = await show("Hello", (last) => (
    <Conversation aria-label="Chat">
      {messages.map(({ id }, index) => (
        <Message key={id} author="Ada" time={index}>
          <Markdown>{index === messages.length - 1 ? last : "Hello"}</Markdown>
        </Message>
      ))}
    </Conversation>
  ));
  expect(timesDrawn(await set("Hello there"), "Block", "Time")).toEqual([1, 0]);
});

const keyOf = ({ id }: { id: string }) => id;

const drawMessage = ({ text }: { text: string }) => <Message author="Ada">{text}</Message>;

test("MessageFeed draws only the message that arrives or streams", async () => {
  const set = await show(messages, (items) => (
    <MessageFeed aria-label="Chat" items={items} itemKey={keyOf}>
      {drawMessage}
    </MessageFeed>
  ));
  const arrived = await set([...messages, { id: "new", text: "New" }]);
  expect(timesDrawn(arrived, "Message")).toEqual([1]);
  const streamed = await set([...messages, { id: "new", text: "New and longer" }]);
  expect(timesDrawn(streamed, "Message")).toEqual([1]);
});

test("PromptInput draws nothing inside it for a letter", async () => {
  await show(null, () => <PromptInput aria-label="Prompt" />);
  const field = host.querySelector("textarea")!;
  field.value = "a";
  const drawn = await componentsDrawn(() =>
    field.dispatchEvent(new InputEvent("input", { bubbles: true })),
  );
  field.value = "ab";
  const next = await componentsDrawn(() =>
    field.dispatchEvent(new InputEvent("input", { bubbles: true })),
  );
  expect(timesDrawn(drawn, "PromptInput")).toEqual([1]);
  expect(next).toEqual(["PromptInput"]);
});
