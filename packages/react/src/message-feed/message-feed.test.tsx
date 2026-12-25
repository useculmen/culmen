import "@culmen/css/conversation.css";
import "@culmen/css/message-feed.css";
import { describeMessageFeed, type Turn } from "@culmen/conformance/message-feed";
import { act, Activity, StrictMode, type ReactNode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { mountWith } from "../story-support/mount.tsx";
import { MessageFeed } from "./message-feed.tsx";

describeMessageFeed(
  (
    {
      class: className,
      turns,
      jumpTo,
      loading = false,
      loadFailed = false,
      onStartReached,
      ...props
    },
    container,
  ) => {
    let given: {
      turns: Turn[];
      jumpTo: string | undefined;
      loading: boolean;
      loadFailed: boolean;
      onStartReached: (() => void) | undefined;
    } = {
      turns: turns.map((text, index) => ({ id: String(index), text })),
      jumpTo,
      loading,
      loadFailed,
      onStartReached,
    };
    const { dispose, set } = mountWith(
      given,
      (now) => (
        <MessageFeed
          {...props}
          className={className}
          items={now.turns}
          itemKey={(turn) => turn.id}
          jumpTo={now.jumpTo}
          loading={now.loading}
          loadFailed={now.loadFailed}
          onStartReached={now.onStartReached}
        >
          {(turn) => <p style={{ margin: 0 }}>{turn.text}</p>}
        </MessageFeed>
      ),
      container,
    );
    const change = async (next: Partial<typeof given>) => {
      given = { ...given, ...next };
      set(given);
    };
    return {
      dispose,
      append: (text) =>
        change({ turns: [...given.turns, { id: String(given.turns.length), text }] }),
      prepend: (texts) =>
        change({
          turns: [
            ...texts.map((text, index) => ({ id: `${given.turns.length} ${index}`, text })),
            ...given.turns,
          ],
        }),
      rewriteLast: (text) =>
        change({ turns: [...given.turns.slice(0, -1), { ...given.turns.at(-1)!, text }] }),
      setLoading: (next, failed = false) => change({ loading: next, loadFailed: failed }),
      stopAsking: () => change({ onStartReached: undefined }),
      jumpTo: (key) => change({ jumpTo: key }),
    };
  },
);

const many = Array.from({ length: 200 }, (_, index) => ({
  id: String(index),
  text: `Turn ${index + 1}`,
}));

const show = <T,>(first: T, view: (given: T) => ReactNode) => {
  const container = document.body.appendChild(document.createElement("main"));
  container.style.cssText = "display: grid; block-size: 300px";
  const { dispose, set } = mountWith(first, view, container);
  onTestFinished(() => {
    dispose();
    container.remove();
  });
  return set;
};

const log = () => document.querySelector<HTMLElement>('[role="log"]')!;

const last = () => log().lastElementChild!.lastElementChild!;

test("jumps once in StrictMode, and again to a message it already went to", async () => {
  const onJump = vi.fn();
  const jump = show<string | undefined>("20", (jumpTo) => (
    <StrictMode>
      <MessageFeed
        aria-label="Chat"
        items={many}
        itemKey={(turn) => turn.id}
        jumpTo={jumpTo}
        onJump={onJump}
      >
        {(turn) => <p>{turn.text}</p>}
      </MessageFeed>
    </StrictMode>
  ));
  await expect.poll(() => onJump.mock.calls).toEqual([["20"]]);
  await expect.poll(() => log().textContent).toContain("Turn 21");
  jump(undefined);
  jump("20");
  await expect.poll(() => onJump.mock.calls).toEqual([["20"], ["20"]]);
});

test("shows its newest message, and still follows it, after React hid it", async () => {
  const set = show<{ mode: "visible" | "hidden"; count: number }>(
    { mode: "visible", count: 100 },
    ({ mode, count }) => (
      <Activity mode={mode}>
        <MessageFeed aria-label="Chat" items={many.slice(0, count)} itemKey={(turn) => turn.id}>
          {(turn) => <p>{turn.text}</p>}
        </MessageFeed>
      </Activity>
    ),
  );
  await expect.poll(() => last().textContent).toBe("Turn 100");
  set({ mode: "hidden", count: 100 });
  set({ mode: "visible", count: 150 });
  await expect.poll(() => last().textContent).toBe("Turn 150");
  await expect
    .poll(() => last().getBoundingClientRect().bottom - log().getBoundingClientRect().bottom)
    .toBeLessThanOrEqual(1);
  set({ mode: "visible", count: 151 });
  await expect.poll(() => last().textContent).toBe("Turn 151");
});

test("renders no message again while a person scrolls among those shown", async () => {
  const rendered = vi.fn();
  show(null, () => (
    <MessageFeed aria-label="Chat" items={many} itemKey={(turn) => turn.id}>
      {(turn) => {
        rendered(turn.id);
        return <p>{turn.text}</p>;
      }}
    </MessageFeed>
  ));
  await expect.poll(() => log().textContent).toContain("Turn 200");
  await new Promise((resolve) => setTimeout(resolve, 100));
  rendered.mockClear();
  log().scrollTop -= 400;
  await expect.poll(() => rendered.mock.calls.length).toBeGreaterThan(0);
  await new Promise((resolve) => setTimeout(resolve, 100));
  const ids = rendered.mock.calls.map(([id]) => id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(ids).not.toContain("199");
});

const frames = () => new Promise((resolve) => setTimeout(resolve, 200));

const top = (text: string) => {
  const found = [...log().querySelectorAll("p")].find((line) => line.textContent === text);
  return found && found.getBoundingClientRect().top - log().getBoundingClientRect().top;
};

test("keeps the focus when Tab moves inside a message that is out of view", async () => {
  const set = show(true, (hasButtons) => (
    <MessageFeed aria-label="Chat" items={many} itemKey={(turn) => turn.id}>
      {(turn) => (
        <p>
          {turn.text}
          {hasButtons && (
            <>
              <button className="first">First</button>
              <button className="second">Second</button>
            </>
          )}
        </p>
      )}
    </MessageFeed>
  ));
  await frames();
  const first = last().querySelector<HTMLElement>(".first")!;
  const second = last().querySelector<HTMLElement>(".second")!;
  first.focus();
  await frames();
  log().scrollTop = 0;
  await expect.poll(() => document.querySelector("[data-kept]")?.contains(first)).toBe(true);
  await userEvent.keyboard("{Tab}");
  expect(document.activeElement).toBe(second);
  set(false);
  log().scrollTop = 600;
  await expect.poll(() => document.querySelector("[data-kept]")).toBeNull();
});

test("returns to the message a person was reading after React hid it", async () => {
  const set = show<"visible" | "hidden">("visible", (mode) => (
    <Activity mode={mode}>
      <MessageFeed aria-label="Chat" items={many} itemKey={(turn) => turn.id}>
        {(turn) => <p>{turn.text}</p>}
      </MessageFeed>
    </Activity>
  ));
  await frames();
  log().scrollTop = 1500;
  await frames();
  const read = [...log().querySelectorAll("p")].find(
    (line) => line.getBoundingClientRect().top > log().getBoundingClientRect().top,
  )!.textContent;
  const before = top(read)!;
  set("hidden");
  set("visible");
  await frames();
  expect(Math.abs(top(read)! - before)).toBeLessThanOrEqual(1);
  expect(document.querySelector("[data-scrolled-away]")).not.toBeNull();
});

test("keeps the page of a server in another time zone, and then shows the days", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const container = document.body.appendChild(document.createElement("main"));
  const midnight = new Date(2026, 7, 20).getTime();
  const minute = 60_000;
  const feed = (offset: number) => (
    <MessageFeed
      aria-label="Chat"
      items={many.slice(0, 2)}
      itemKey={(turn) => turn.id}
      time={(turn) => midnight + offset + (turn.id === "0" ? -minute : minute)}
    >
      {(turn) => <p>{turn.text}</p>}
    </MessageFeed>
  );
  container.innerHTML = renderToString(feed(5 * 60 * minute));
  const line = container.querySelector("p");
  const onRecoverableError = vi.fn();
  const root = await act(async () => hydrateRoot(container, feed(0), { onRecoverableError }));
  expect(onRecoverableError).not.toHaveBeenCalled();
  expect(line!.isConnected).toBe(true);
  expect(container.querySelectorAll(".culmen-message-feed__day")).toHaveLength(2);
  await act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});
