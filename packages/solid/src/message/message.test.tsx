import "@culmen/css/message.css";
import { describeMessage } from "@culmen/conformance/message";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vitest";
import { Message } from "./message.tsx";

describeMessage((props, container) => {
  const dispose = render(() => <Message {...props} />, container);
  flush();
  return dispose;
});

test("keeps focus on the message when trying again takes the button away", () => {
  const container = document.body.appendChild(document.createElement("main"));
  const [status, setStatus] = createSignal<"sending" | "failed" | undefined>("failed");
  const dispose = render(
    () => (
      <Message author="You" status={status()} onRetry={() => setStatus("sending")}>
        Hello
      </Message>
    ),
    container,
  );
  flush();
  const retry = container.querySelector("button")!;
  retry.focus();
  retry.click();
  flush();
  expect(retry.isConnected).toBe(false);
  expect(document.activeElement).toBe(container.querySelector("article"));
  dispose();
  container.remove();
});
