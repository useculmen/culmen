import "@culmen/css/captions.css";
import type { ChatMessage } from "@culmen/core";
import { captionMessages, describeCaptions } from "@culmen/conformance/captions";
import { expect, test } from "vitest";
import { componentsDrawn } from "../story-support/drawn.ts";
import { mount, mountWith } from "../story-support/mount.tsx";
import { Captions } from "./captions.tsx";

describeCaptions(({ class: className, ...props }, container) =>
  mount(<Captions messages={captionMessages} {...props} className={className} />, container),
);

const streaming = (text: string): ChatMessage => ({
  id: "3",
  from: "assistant",
  parts: [{ type: "text", id: "3", text, streaming: true }],
});

test("draws only the line that changed", async () => {
  const container = document.body.appendChild(document.createElement("div"));
  const { dispose, set } = mountWith(
    [captionMessages[1]!, streaming("Three")],
    (given) => <Captions messages={given} />,
    container,
  );
  const lines = () => [...container.querySelectorAll(".culmen-captions__line")];
  const before = lines();
  const linesDrawn = async (...next: ChatMessage[]) =>
    (await componentsDrawn(() => set(next))).filter((name) => name === "Line");
  expect(await linesDrawn(captionMessages[1]!, streaming("Three invoices"))).toHaveLength(1);
  expect(lines()).toEqual(before);
  expect(before[1]!.textContent).toBe("AgentThree invoices");
  expect(await linesDrawn({ ...captionMessages[1]! }, streaming("Three invoices"))).toEqual([]);
  dispose();
  container.remove();
});
