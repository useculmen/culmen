import "@culmen/css/conversation.css";
import type { RunConnection } from "@culmen/core/engines/runs";
import axe from "axe-core";
import type { ReactNode } from "react";
import { flushSync } from "react-dom";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { Conversation } from "./conversation/conversation.tsx";
import { MessageFeed } from "./message-feed/message-feed.tsx";
import { RequestInbox } from "./request-inbox/request-inbox.tsx";
import { mountWith } from "./story-support/mount.tsx";

const line = () => document.querySelector("[data-connection]")?.textContent;

const spoken = () =>
  [...document.querySelectorAll(".culmen-live-region")]
    .map(({ textContent }) => textContent)
    .join("");

const pass = (milliseconds: number) => flushSync(() => vi.advanceTimersByTime(milliseconds));

let dispose = () => {};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  document.body.classList.add("culmen");
});

afterEach(() => {
  dispose();
  vi.useRealTimers();
  document.body.replaceChildren();
});

const show = (first: RunConnection, view: (connection: RunConnection) => ReactNode) => {
  const changing = mountWith(
    first,
    view,
    document.body.appendChild(document.createElement("main")),
  );
  dispose = changing.dispose;
  return changing.set;
};

const parts: Record<string, (connection: RunConnection) => ReactNode> = {
  Conversation: (connection) => (
    <Conversation aria-label="Chat" connection={connection}>
      <p>Hello</p>
    </Conversation>
  ),
  MessageFeed: (connection) => (
    <MessageFeed
      aria-label="Chat"
      connection={connection}
      items={["Hello"]}
      itemKey={(item) => item}
    >
      {(item) => <p>{item}</p>}
    </MessageFeed>
  ),
  RequestInbox: (connection) => (
    <RequestInbox
      connection={connection}
      items={[{ id: "a", title: "Deploy", kind: "approval" }]}
    />
  ),
};

test.each(Object.entries(parts))(
  "%s says when the connection is lost, and not for a short break",
  async (_, view) => {
    const enter = show("live", view);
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
  },
);

test("says at once that it opened without a connection", () => {
  show("offline", parts["Conversation"]!);
  expect(line()).toBe("Offline. Trying to connect again");
  pass(100);
  expect(spoken()).toBe("Offline. Trying to connect again");
});
