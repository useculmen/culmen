import "@culmen/css/message-feed.css";
import "@culmen/css/message.css";
import "@culmen/tokens/theme.css";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, describe, expect, test } from "vitest";
import { commands } from "vitest/browser";
import { Message } from "../message/message.tsx";
import { MessageFeed } from "./message-feed.tsx";

const samples = 60;

const messageOf = (index: number) => ({
  id: String(index),
  text: `Message ${index} ${"that says a little more ".repeat((index * 7) % 13)}`,
  time: index * 600_000,
});

const nextFrame = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

const p95 = (values: readonly number[]) =>
  values.toSorted((a, b) => a - b)[Math.ceil(0.95 * values.length) - 1]!;

const measure = async (step: () => void) => {
  const times: number[] = [];
  for (let index = 0; index < samples; index += 1) {
    const start = performance.now();
    step();
    flush();
    times.push(performance.now() - start);
    await nextFrame();
  }
  return p95(times);
};

let dispose: (() => void) | undefined;

describe("MessageFeed performance with 10,000 messages", () => {
  afterEach(async () => {
    await commands.throttleCPU(1);
    dispose?.();
    document.body.replaceChildren();
  });

  test("scrolls and takes a new message within 50 ms at 4x CPU", async ({ annotate }) => {
    const [items, setItems] = createSignal(
      Array.from({ length: 10_000 }, (_, index) => messageOf(index)),
    );
    const host = document.createElement("div");
    host.style.cssText = "inline-size: 40rem; block-size: 40rem";
    document.body.append(host);
    dispose = render(
      () => (
        <MessageFeed
          aria-label="Launch"
          items={items()}
          itemKey={(item) => item.id}
          time={(item) => item.time}
          describe={(item) => item.text}
        >
          {(item) => (
            <Message from="person" author="Ada" time={item().time}>
              {item().text}
            </Message>
          )}
        </MessageFeed>
      ),
      host,
    );
    await nextFrame();
    const viewport = host.querySelector<HTMLElement>('[role="log"]')!;
    await commands.throttleCPU(4);
    const scroll = await measure(() => {
      viewport.scrollTop -= 300;
      viewport.dispatchEvent(new Event("scroll"));
    });
    const arrive = await measure(() =>
      setItems((current) => [...current, messageOf(current.length)]),
    );
    const { nodes } = await commands.countDOM();
    const summary = `scroll 300 px: p95 ${scroll.toFixed(1)} ms; new message: p95 ${arrive.toFixed(1)} ms; ${nodes} nodes`;
    await annotate(summary);
    expect(viewport.querySelectorAll(".culmen-message-feed__item").length).toBeLessThan(40);
    expect(Math.max(scroll, arrive), summary).toBeLessThanOrEqual(50);
  });
});
