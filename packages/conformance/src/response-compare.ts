import type { ComparedResponse } from "@culmen/core";
import spec from "@culmen/core/specs/response-compare";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { describeStatic, type StaticContract } from "./static.ts";

export interface ResponseCompareContract extends StaticContract<typeof spec> {
  "aria-label"?: string;
  primary?: string | null;
  onPrimaryChange?: ((primary: string | null) => void) | undefined;
}

export type Render = (props: ResponseCompareContract, container: HTMLElement) => () => void;

export type ComparedText = ComparedResponse & { text: string };

export type RenderLive = (
  props: ResponseCompareContract & { responses: readonly ComparedText[] },
  container: HTMLElement,
) => { update: (responses: readonly ComparedText[]) => void; dispose: () => void };

export const responsesFixture: readonly ComparedText[] = [
  { id: "swift", label: "Swift", description: "1.2 s", text: "Yes." },
  { id: "deep", label: "Deep", description: "8 s", text: "Yes, because it is anchored." },
];

const bodies = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLElement>(".culmen-response-compare__body"),
];

const visible = (root: HTMLElement) =>
  bodies(root)
    .filter((body) => body.offsetHeight > 0)
    .map((body) => body.textContent);

const button = (root: HTMLElement, name: string) =>
  [...root.querySelectorAll("button")].find(
    (found) => (found.getAttribute("aria-label") ?? found.textContent) === name,
  )!;

const sized = (inlineSize: string) => {
  const host = document.createElement("main");
  host.style.inlineSize = inlineSize;
  document.body.append(host);
  return host;
};

export function describeResponseCompare(render: Render, renderLive?: RenderLive) {
  const mount = describeStatic<typeof spec, ResponseCompareContract>(spec, render, {
    "aria-label": "Responses",
    onPrimaryChange: () => {},
  });
  const disposers: (() => void)[] = [];
  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
  });

  const live = (props: Partial<ResponseCompareContract>, host = sized("20rem")) => {
    const { update, dispose } = renderLive!(
      { "aria-label": "Responses", ...props, responses: responsesFixture },
      host,
    );
    disposers.push(dispose);
    return { root: host.querySelector<HTMLElement>(".culmen-response-compare")!, update };
  };

  describe("ResponseCompare", () => {
    test("stands the responses side by side when there is room", () => {
      const root = mount({}, sized("50rem"));
      const [first, second] = bodies(root).map((body) => body.getBoundingClientRect());
      expect(first!.top).toBe(second!.top);
      expect(second!.left).toBeGreaterThan(first!.right);
      expect(button(root, "Swift").offsetHeight).toBe(0);
    });

    test("shows only the response in use when there is little room", () => {
      const root = mount({}, sized("20rem"));
      expect(visible(root)).toEqual([responsesFixture[1]!.text]);
      expect(button(root, "Deep").getAttribute("aria-pressed")).toBe("true");
    });

    test("marks the response in use with text", () => {
      expect(button(mount(), "In use: Deep").getAttribute("aria-pressed")).toBe("true");
      expect(button(mount(), "Use this response: Swift").getAttribute("aria-pressed")).toBe(
        "false",
      );
    });
  });

  describe.runIf(renderLive)("ResponseCompare behavior", () => {
    test("switches between responses where one shows at a time", async () => {
      const { root } = live({});
      expect(visible(root)).toEqual(["Yes."]);
      await userEvent.click(button(root, "Deep"));
      expect(visible(root)).toEqual([responsesFixture[1]!.text]);
    });

    test("shows another response when the one the person chose is gone", async () => {
      const { root, update } = live({ primary: "swift" });
      await userEvent.click(button(root, "Deep"));
      update([responsesFixture[0]!]);
      expect(visible(root)).toEqual(["Yes."]);
    });

    test("reports the response to use, and null when it is pressed again", async () => {
      const onPrimaryChange = vi.fn();
      const { root } = live({ primary: "deep", onPrimaryChange }, sized("50rem"));
      await userEvent.click(button(root, "Use this response: Swift"));
      await userEvent.click(button(root, "In use: Deep"));
      expect(onPrimaryChange.mock.calls.map(([primary]) => primary)).toEqual(["swift", null]);
    });

    test("only shows the responses without onPrimaryChange", () => {
      const { root } = live({}, sized("50rem"));
      expect(root.querySelector(".culmen-response-compare__use")).toBeNull();
    });

    test("updates only the response that streams", async () => {
      const { root, update } = live({}, sized("50rem"));
      const before = bodies(root);
      const changed: Node[] = [];
      const observer = new MutationObserver((records) =>
        changed.push(...records.map(({ target }) => target)),
      );
      observer.observe(root, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
      });
      update([responsesFixture[0]!, { ...responsesFixture[1]!, text: "Yes, and more." }]);
      await expect.poll(() => changed.length).toBeGreaterThan(0);
      observer.disconnect();
      expect(changed.every((node) => before[1]!.contains(node))).toBe(true);
      expect(before[1]!.textContent).toBe("Yes, and more.");
    });
  });
}
