import "@culmen/css/message.css";
import "@culmen/css/message-parts.css";
import { describeMessageParts } from "@culmen/conformance/message-parts";
import { messagePartsFixture } from "@culmen/conformance/samples/message-parts";
import type { MessageFile, MessagePart } from "@culmen/core";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, expect, test, vi } from "vitest";
import { Message } from "../message/message.tsx";
import { MessageParts, type MessagePartsProps } from "./message-parts.tsx";

describeMessageParts((props, container) => {
  const dispose = render(() => <MessageParts parts={messagePartsFixture} {...props} />, container);
  flush();
  return dispose;
});

let cleanUp: (() => void) | undefined;
afterEach(() => cleanUp?.());

const mount = (props: MessagePartsProps) => {
  const container = document.body.appendChild(document.createElement("main"));
  const dispose = render(
    () => (
      <Message author="Assistant" streaming>
        <MessageParts {...props} />
      </Message>
    ),
    container,
  );
  flush();
  cleanUp = () => {
    dispose();
    container.remove();
  };
  return container;
};

const text = (value: string, streaming = true): MessagePart => ({
  type: "text",
  id: "text",
  text: value,
  streaming,
});

const file = (fields: Partial<MessageFile>): MessagePart => ({
  type: "file",
  id: "file",
  kind: "document",
  name: "notes.txt",
  ...fields,
});

test("leaves the message empty until there is something to show, so it can say it is working", () => {
  const [parts, setParts] = createSignal<readonly MessagePart[]>([text("")]);
  const container = mount({
    get parts() {
      return parts();
    },
  });
  const content = container.querySelector(".culmen-message__content")!;
  expect(content.matches(":empty")).toBe(true);
  setParts([text("Hello")]);
  flush();
  expect(content.textContent).toBe("Hello");
});

const call = (status: "running" | "done", output?: string): MessagePart => ({
  type: "tool-call",
  id: "read",
  tool: "read_file",
  status,
  input: '{"path":"a.ts"}',
  ...(output === undefined ? {} : { output }),
});

test("keeps an open tool call and its element while the call goes on", () => {
  const [parts, setParts] = createSignal<readonly MessagePart[]>([call("running")]);
  const container = mount({
    get parts() {
      return parts();
    },
  });
  const details = container.querySelector("details")!;
  details.querySelector("summary")!.click();
  flush();
  setParts([call("done", "42 lines")]);
  flush();
  expect(container.querySelector("details")).toBe(details);
  expect(details.open).toBe(true);
  expect([...details.querySelectorAll("code")].map((code) => code.textContent)).toEqual([
    '{\n  "path": "a.ts"\n}',
    "42 lines",
  ]);
});

const calls = (...statuses: ("running" | "waiting" | "done")[]): readonly MessagePart[] =>
  statuses.map(
    (status, index) => ({ ...call("done"), id: `call-${index}`, status }) as MessagePart,
  );

test("folds tool calls in a row and keeps an open one, its element and the focus", () => {
  const [parts, setParts] = createSignal(calls("running"));
  const container = mount({
    get parts() {
      return parts();
    },
  });
  const details = container.querySelector("details")!;
  const summary = details.querySelector("summary")!;
  summary.focus();
  summary.click();
  flush();
  expect(container.querySelector(".culmen-tool-call-group__line")).toBeNull();
  setParts(calls("done", "running"));
  flush();
  setParts(calls("done", "done", "done"));
  flush();
  expect(container.querySelector("details")).toBe(details);
  expect(details.open).toBe(true);
  expect(details.checkVisibility()).toBe(true);
  expect(document.activeElement).toBe(summary);
  expect(container.querySelector(".culmen-tool-call-group__label")!.textContent).toBe("3 steps");
});

test("says how long the calls of a line took when the app knows it", () => {
  const toolCallDuration = vi.fn((given: readonly { id: string }[]) => given.length * 2);
  const container = mount({
    parts: [...calls("done", "done"), text("Then", false)],
    toolCallDuration,
  });
  expect(container.querySelector(".culmen-tool-call-group__label")!.textContent).toBe(
    "2 steps, 4s",
  );
});

test("lets the app draw a call inside a group, in view while it waits for a person", () => {
  const container = mount({
    parts: calls("done", "waiting", "done"),
    toolCall: (asked) => <button type="button">Allow {asked().id}</button>,
  });
  expect(container.querySelector(".culmen-tool-call")).toBeNull();
  const buttons = [...container.querySelectorAll(".culmen-tool-call-group__call button")];
  expect(buttons.map((button) => [button.textContent, button.checkVisibility()])).toEqual([
    ["Allow call-0", false],
    ["Allow call-1", true],
    ["Allow call-2", false],
  ]);
});

test("shows a prompt as it was typed", () => {
  const container = mount({ plain: true, parts: [text("Use **two**\nlines", false)] });
  expect(container.querySelector("strong")).toBeNull();
  expect(container.querySelector("p")!.textContent).toBe("Use **two**\nlines");
});

test("lets the app draw a tool call, such as one that waits for a person", () => {
  const container = mount({
    parts: messagePartsFixture,
    toolCall: (asked) => <button type="button">Allow {asked().tool}</button>,
  });
  expect(container.querySelector("button")!.textContent).toBe("Allow read_file");
  expect(container.querySelector(".culmen-tool-call")).toBeNull();
});

test("never links to an address that runs code", () => {
  const container = mount({ parts: [file({ url: "javascript:alert(1)" })] });
  expect(container.querySelector("a")).toBeNull();
  expect(container.textContent).toContain("notes.txt");
});

test("downloads a file whose address holds its content, because a browser does not open it", () => {
  const container = mount({ parts: [file({ url: "data:text/plain,Hello" })] });
  expect(container.querySelector("a")!.download).toBe("notes.txt");
});

test("shows a link in place of a picture that does not load", async () => {
  const container = mount({
    parts: [file({ kind: "image", name: "chart.png", url: "data:image/png;base64,AAAA" })],
  });
  await vi.waitFor(() => {
    flush();
    expect(container.querySelector("a")?.textContent).toBe("chart.png");
  });
});

test("opens a picture and a file through the app", () => {
  const onOpenFile = vi.fn();
  const picture = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4"/>')}`;
  const container = mount({
    onOpenFile,
    parts: [
      file({ id: "a", kind: "image", name: "chart.svg", url: picture }),
      file({ id: "b", url: "https://a.example/notes.txt" }),
    ],
  });
  const buttons = [...container.querySelectorAll("button")];
  expect(buttons[0]!.getAttribute("aria-label")).toBe("Open chart.svg");
  for (const button of buttons) button.click();
  expect(onOpenFile.mock.calls).toEqual([["a"], ["b"]]);
});

test("draws math and diagrams with the libraries the app passes", async () => {
  const container = mount({
    parts: [text('Take $x^2$\n\n```mermaid\npie\n  "a" : 1\n```', false)],
    math: () => import("temml"),
    diagram: () => import("mermaid"),
  });
  await expect.poll(() => container.querySelector("math msup"), { timeout: 10_000 }).not.toBeNull();
  await expect
    .poll(() => container.querySelector("figure img"), { timeout: 10_000 })
    .not.toBeNull();
});

const picture = "https://a.example/chart.png?user=1";

const loadedBy = (container: Element) =>
  [...container.querySelectorAll("img, video, audio, source")].map((element) =>
    element.getAttribute("src"),
  );

test("loads no file from an address the app has not allowed, on a prompt or in a closed call", () => {
  const container = mount({
    parts: [
      file({ id: "a", kind: "image", name: "chart.png", url: picture }),
      file({ id: "b", kind: "image", name: "own.png", url: "/own.png" }),
      file({ id: "c", kind: "audio", name: "talk.mp3", url: "https://a.example/talk.mp3" }),
      {
        ...call("done"),
        files: [{ id: "d", kind: "video", name: "run.mp4", url: "https://a.example/run.mp4" }],
      } as MessagePart,
    ],
  });
  expect(loadedBy(container)).toEqual([]);
  expect(
    [...container.querySelectorAll("a")].map((link) => [
      link.textContent,
      link.getAttribute("href"),
    ]),
  ).toEqual([
    ["chart.png", picture],
    ["own.png", "/own.png"],
    ["talk.mp3", "https://a.example/talk.mp3"],
    ["run.mp4", "https://a.example/run.mp4"],
  ]);
});

test("shows a file in place when the app allows its origin or gives another address", () => {
  const [media, setMedia] = createSignal<MessagePartsProps["media"]>(["https://a.example"]);
  const container = mount({
    get media() {
      return media();
    },
    parts: [
      file({ id: "a", kind: "image", url: picture }),
      file({ id: "b", kind: "video", url: "https://b.example/run.mp4" }),
    ],
  });
  expect(loadedBy(container)).toEqual([picture]);
  setMedia(() => (_: string, kind: string) => (kind === "video" ? "/proxy/run.mp4" : undefined));
  flush();
  expect(loadedBy(container)).toEqual(["/proxy/run.mp4"]);
});

test("plays a recording that its address holds", () => {
  const url = "data:audio/mpeg;base64,SUQzBAAAAAAAAAAA";
  expect(loadedBy(mount({ parts: [file({ kind: "audio", url })] }))).toEqual([url]);
});

const streamed = (input: string, waiting: "waiting" | "running" = "waiting"): MessagePart[] => [
  { ...call("done"), id: "ask", status: waiting } as MessagePart,
  { ...call("done"), id: "other", status: "preparing", input } as MessagePart,
];

test("keeps the focus and the words in a waiting call while another call streams its input", () => {
  const [parts, setParts] = createSignal(streamed("{"));
  const container = mount({
    get parts() {
      return parts();
    },
    toolCall: (asked) =>
      asked().status === "waiting" ? <input aria-label="Reason" /> : <p>{asked().input}</p>,
  });
  const input = container.querySelector("input")!;
  input.focus();
  input.value = "Only the";
  setParts(streamed('{"path"'));
  flush();
  expect(container.querySelector("input")).toBe(input);
  expect(document.activeElement).toBe(input);
  expect(container.querySelector("p")!.textContent).toBe('{"path"');
  setParts(streamed('{"path"', "running"));
  flush();
  expect(container.querySelector("input")).toBeNull();
});

const partsWith = (said: string): MessagePart[] => [
  ...calls("done", "done"),
  { type: "text", id: "first", text: "Some **bold** words", streaming: false },
  file({ url: "https://a.example/notes.txt" }),
  { type: "source", id: "s", title: "Guide", url: "https://a.example/guide" },
  text(said),
];

test("changes only the part that streams", async () => {
  const [parts, setParts] = createSignal(partsWith("Hello"));
  const container = mount({
    get parts() {
      return parts();
    },
  });
  const root = container.querySelector(".culmen-message-parts")!;
  const streaming = root.querySelectorAll(".culmen-markdown")[1]!;
  const changes: Node[] = [];
  const observer = new MutationObserver((records) =>
    changes.push(...records.map(({ target }) => target)),
  );
  observer.observe(root, { subtree: true, childList: true, characterData: true, attributes: true });
  setParts(partsWith("Hello there"));
  flush();
  await vi.waitFor(() => expect(changes).not.toEqual([]));
  observer.disconnect();
  expect(streaming.textContent).toBe("Hello there");
  expect(changes.filter((node) => !streaming.contains(node))).toEqual([]);
});

const thinking = (streaming: boolean): MessagePart[] => [
  { ...call("done"), id: "a" } as MessagePart,
  { type: "reasoning", id: "r", text: "", streaming },
  { ...call("running"), id: "b" } as MessagePart,
];

test("keeps an open call when an empty thought before it ends", () => {
  const [parts, setParts] = createSignal(thinking(true));
  const container = mount({
    get parts() {
      return parts();
    },
  });
  const last = () => [...container.querySelectorAll("details")].at(-1)!;
  const details = last();
  details.open = true;
  setParts(thinking(false));
  flush();
  expect(last()).toBe(details);
});

test("lets a person copy the code in a text", () => {
  const fence = "Run this:\n\n```sh\npnpm check\n```";
  const container = mount({ parts: [{ type: "text", id: "text", text: fence, streaming: false }] });
  const block = container.querySelector(".culmen-markdown .culmen-code-block")!;
  expect(block.querySelector("pre")!.textContent).toBe("pnpm check");
  expect(block.querySelector("button")!.getAttribute("aria-label")).toBe("Copy");
});

const drawing = (width: number, height: number) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"/>`)}`;

const boxOf = (element: Element) => {
  const box = element.getBoundingClientRect();
  return [Math.round(box.width), Math.round(box.height)];
};

test.each([
  [800, 400, 320, 160],
  [400, 800, 160, 320],
  [60, 30, 60, 30],
])("keeps the place of a picture of %i by %i while it loads", async (width, height, wide, high) => {
  const container = mount({
    onOpenFile: () => {},
    parts: [file({ kind: "image", url: drawing(width, height), width, height })],
  });
  const image = container.querySelector("img")!;
  expect(image.loading).toBe("lazy");
  expect(image.complete).toBe(false);
  expect(boxOf(image)).toEqual([wide, high]);
  expect(boxOf(image.closest("button")!)[0]).toBe(wide);
  await expect.poll(() => image.naturalWidth).toBe(width);
  expect(boxOf(image)).toEqual([wide, high]);
  container.style.inlineSize = "102px";
  const narrow = Math.min(100, wide);
  expect(boxOf(image)).toEqual([narrow, Math.round((narrow * height) / width)]);
});

test("shows a picture whose size is wrong, whole and large enough to press", async () => {
  const container = mount({
    onOpenFile: () => {},
    parts: [file({ kind: "image", url: drawing(400, 800), width: 1, height: 1 })],
  });
  const image = container.querySelector("img")!;
  await expect.poll(() => image.naturalWidth).toBe(400);
  const [wide, high] = boxOf(image.closest("button")!);
  expect(wide).toBeGreaterThanOrEqual(24);
  expect(high).toBeGreaterThanOrEqual(24);
  expect(getComputedStyle(image).objectFit).toBe("scale-down");
});
