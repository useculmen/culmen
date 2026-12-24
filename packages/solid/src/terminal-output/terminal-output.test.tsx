import "@culmen/css/terminal-output.css";
import { describeTerminalOutput } from "@culmen/conformance/terminal-output";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { TerminalOutput } from "./terminal-output.tsx";

describeTerminalOutput((props, container) => {
  const dispose = render(
    () => <TerminalOutput {...props} output={props.children ?? ""} />,
    container,
  );
  flush();
  return dispose;
});

let dispose = () => {};

afterEach(() => dispose());

test("turns terminal color codes into marked spans and names the status itself", () => {
  const escape = String.fromCharCode(27);
  dispose = render(
    () => (
      <TerminalOutput
        status="failed"
        output={`${escape}[1;31mFAIL${escape}[0m upload.test.ts ${escape}[2m(12 ms)${escape}[0m`}
      />
    ),
    document.body,
  );
  flush();
  const code = document.querySelector(".culmen-terminal-output__code")!;
  expect(code.textContent).toBe("FAIL upload.test.ts (12 ms)");
  expect(
    [...code.querySelectorAll("span")].map((span) => [span.textContent, { ...span.dataset }]),
  ).toEqual([
    ["FAIL", { color: "red", bold: "" }],
    ["(12 ms)", { dim: "" }],
  ]);
  expect(document.querySelector(".culmen-terminal-output__status")!.textContent).toBe("Failed");
  expect(document.querySelector(".culmen-terminal-output__command")).toBeNull();
});

const escape = String.fromCharCode(27);

test("keeps a color that runs over several lines on each of them", () => {
  dispose = render(
    () => <TerminalOutput lineNumbers output={`${escape}[31mone\ntwo${escape}[0m\nthree`} />,
    document.body,
  );
  flush();
  const lines = [...document.querySelectorAll(".culmen-code-block__line")];
  expect(lines.map((line) => line.querySelector("[data-color]")?.textContent)).toEqual([
    "one\n",
    "two",
    undefined,
  ]);
});

const printed = (count: number) =>
  Array.from({ length: count }, (_, index) => `step ${index + 1}\n`).join("");

const frames = () =>
  new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

const jumpButton = () => document.querySelector<HTMLElement>(".culmen-terminal-output__jump");

const follow = async (lineNumbers: boolean) => {
  const [output, setOutput] = createSignal(printed(60));
  dispose = render(
    () => <TerminalOutput follow lineNumbers={lineNumbers} output={output()} />,
    document.body,
  );
  flush();
  await frames();
  const view = document.querySelector<HTMLElement>(".culmen-terminal-output__pre")!;
  const print = async (count: number) => {
    setOutput(printed(count));
    flush();
    await frames();
  };
  const atEnd = () => view.scrollHeight - view.scrollTop - view.clientHeight <= 2;
  return { view, jump: jumpButton, print, atEnd };
};

test.each([false, true])(
  "follows the end of arriving output until the reader scrolls up (numbered: %s)",
  async (numbered) => {
    const { view, jump, print, atEnd } = await follow(numbered);
    expect(atEnd()).toBe(true);
    await print(90);
    expect(atEnd()).toBe(true);
    expect(jump()).toBeNull();

    view.scrollTop = 100;
    await vi.waitFor(() => expect(jump()).not.toBeNull());
    await print(120);
    expect(view.scrollTop).toBe(100);

    view.scrollTop = view.scrollHeight;
    await vi.waitFor(() => expect(jump()).toBeNull());
    await print(150);
    expect(atEnd()).toBe(true);
  },
);

test("follows again once shorter output leaves nothing to scroll", async () => {
  const { view, jump, print, atEnd } = await follow(false);
  view.scrollTop = 0;
  await vi.waitFor(() => expect(jump()).not.toBeNull());
  await print(2);
  await vi.waitFor(() => expect(jump()).toBeNull());
  await print(90);
  expect(atEnd()).toBe(true);
});

test("jumps to the end from its button and follows again", async () => {
  const { view, jump, print, atEnd } = await follow(false);
  view.scrollTop = 0;
  await vi.waitFor(() => expect(jump()).not.toBeNull());
  expect(jump()!.getAttribute("aria-label")).toBe("Jump to the end");
  jump()!.focus();
  await userEvent.keyboard("{Enter}");
  await vi.waitFor(() => expect(jump()).toBeNull());
  expect(document.activeElement).toBe(view);
  await print(90);
  expect(atEnd()).toBe(true);
});

test("moves nothing around the output when the jump button shows", async () => {
  const { view, jump } = await follow(false);
  const figure = view.parentElement!;
  const height = figure.offsetHeight;
  view.scrollTop = 0;
  await vi.waitFor(() => expect(jump()).not.toBeNull());
  expect(figure.offsetHeight).toBe(height);
});

test("lets the reader scroll up by less than what arrives in the same frame", async () => {
  const { view, jump, print } = await follow(false);
  await new Promise((resolve) => setTimeout(resolve));
  const printing = print(90);
  view.scrollTop -= 10;
  await printing;
  await vi.waitFor(() => expect(jump()).not.toBeNull());
  expect(view.scrollHeight - view.scrollTop - view.clientHeight).toBeGreaterThan(2);
});
