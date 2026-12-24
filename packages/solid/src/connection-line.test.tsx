import "@culmen/css/conversation.css";
import "@culmen/css/request-inbox.css";
import { sharedAnnouncer, type RequestRow } from "@culmen/core";
import type { RunConnection } from "@culmen/core/engines/runs";
import { render, type JSX } from "@solidjs/web";
import axe from "axe-core";
import { createSignal, flush } from "solid-js";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { Conversation } from "./conversation/conversation.tsx";
import { MessageFeed } from "./message-feed/message-feed.tsx";
import { RequestInbox } from "./request-inbox/request-inbox.tsx";

const line = () => document.querySelector("[data-connection]")?.textContent;

const spoken = () =>
  [...document.querySelectorAll(".culmen-live-region")]
    .map(({ textContent }) => textContent)
    .join("");

const pass = (milliseconds: number) => {
  vi.advanceTimersByTime(milliseconds);
  flush();
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  document.body.classList.add("culmen");
});

afterEach(() => {
  vi.useRealTimers();
  document.body.replaceChildren();
});

const parts: Record<string, (props: { connection: RunConnection }) => JSX.Element> = {
  Conversation: (props) => (
    <Conversation aria-label="Chat" connection={props.connection}>
      <p>Hello</p>
    </Conversation>
  ),
  MessageFeed: (props) => (
    <MessageFeed
      aria-label="Chat"
      connection={props.connection}
      items={["Hello"]}
      itemKey={(item) => item}
    >
      {(item) => <p>{item()}</p>}
    </MessageFeed>
  ),
  RequestInbox: (props) => (
    <RequestInbox
      connection={props.connection}
      items={[{ id: "a", title: "Deploy", kind: "approval" }]}
    />
  ),
};

test.each(Object.entries(parts))(
  "%s says when the connection is lost, and not for a short break",
  async (_, Part) => {
    const [connection, setConnection] = createSignal<RunConnection>("live");
    const enter = (next: RunConnection) => {
      setConnection(next);
      flush();
    };
    const dispose = render(
      () => <Part connection={connection()} />,
      document.body.appendChild(document.createElement("main")),
    );
    flush();
    enter("offline");
    pass(900);
    enter("live");
    pass(2000);
    expect(line()).toBeUndefined();
    document.querySelector<HTMLElement>("[role=log], button")!.focus();
    const focused = document.activeElement;
    enter("offline");
    pass(600);
    enter("catching-up");
    pass(400);
    expect(line()).toBe("Catching up");
    pass(200);
    expect(spoken()).toBe("");
    enter("offline");
    pass(1000);
    expect(document.activeElement).toBe(focused);
    expect(line()).toBe("Offline. Trying to connect again");
    pass(100);
    expect(spoken()).toBe("Offline. Trying to connect again");
    enter("catching-up");
    pass(500);
    enter("offline");
    pass(500);
    expect(line()).toBe("Offline. Trying to connect again");
    vi.useRealTimers();
    const { violations } = await axe.run(document.body);
    expect(violations.map(({ id }) => id)).toEqual([]);
    enter("live");
    expect(line()).toBeUndefined();
    expect(spoken()).toBe("Connected again");
    dispose();
  },
);

test("says at once that it opened without a connection", () => {
  const dispose = render(
    () => <Conversation aria-label="Chat" connection="offline" />,
    document.body,
  );
  flush();
  expect(line()).toBe("Offline. Trying to connect again");
  pass(100);
  expect(spoken()).toBe("Offline. Trying to connect again");
  dispose();
});

test("reads a new request first, and a lost connection once for two parts", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
  const [connection, setConnection] = createSignal<RunConnection>("live");
  const [items, setItems] = createSignal<RequestRow[]>([
    { id: "a", title: "Deploy", kind: "approval" },
  ]);
  const earlier = sharedAnnouncer().history().length;
  const release = sharedAnnouncer().hold();
  const heard = () => sharedAnnouncer().history().slice(earlier);
  const dispose = render(
    () => (
      <>
        <Conversation aria-label="Chat" connection={connection()} />
        <RequestInbox connection={connection()} items={items()} />
      </>
    ),
    document.body,
  );
  setConnection("offline");
  flush();
  await vi.advanceTimersByTimeAsync(1200);
  setItems((before) => [...before, { id: "b", title: "Publish", kind: "approval" }]);
  flush();
  await vi.advanceTimersByTimeAsync(200);
  release();
  await vi.advanceTimersByTimeAsync(20_000);
  expect(heard()).toEqual([
    { text: "New request: Publish", priority: "now" },
    { text: "Offline. Trying to connect again", priority: "next" },
  ]);
  dispose();
});
