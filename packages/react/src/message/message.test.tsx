import "@culmen/css/message.css";
import { describeMessage } from "@culmen/conformance/message";
import { act } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { expect, test, vi } from "vitest";
import { mount, mountWith } from "../story-support/mount.tsx";
import { Message } from "./message.tsx";

describeMessage(({ class: className, ...props }, container) =>
  mount(<Message {...props} className={className} />, container),
);

test("keeps focus on the message when trying again takes the button away", () => {
  const container = document.body.appendChild(document.createElement("main"));
  const { set, dispose } = mountWith<"sending" | "failed" | undefined>(
    "failed",
    (status) => (
      <Message author="You" status={status} onRetry={() => set("sending")}>
        Hello
      </Message>
    ),
    container,
  );
  const retry = container.querySelector("button")!;
  retry.focus();
  retry.click();
  expect(retry.isConnected).toBe(false);
  expect(document.activeElement).toBe(container.querySelector("article"));
  dispose();
  container.remove();
});

test("shows the reader's time after a server in another time zone rendered it", async () => {
  const message = (
    <Message author="Ada" from="person" time="2026-10-14T09:05:00Z">
      Hello
    </Message>
  );
  const container = document.body.appendChild(document.createElement("main"));
  container.innerHTML = renderToString(message);
  const time = () => container.querySelector("time")!;
  const local = time().textContent;
  time().textContent = "3:33 AM";
  const report = vi.spyOn(console, "error");
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const root = await act(async () => hydrateRoot(container, message));
  expect(time().textContent).toBe(local);
  expect(report).not.toHaveBeenCalled();
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
  report.mockRestore();
  container.remove();
});
