import spec from "@culmen/core/specs/comment-layer";
import {
  createCommentPlaces,
  type ChangeDetails,
  type CommentLayerThread,
  type CommentTarget,
  type NewCommentThread,
} from "@culmen/core";
import { describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";
import { describeStatic, type StaticContract } from "./static.ts";

export type CommentLayerContract = StaticContract<typeof spec> & {
  threads?: readonly CommentLayerThread[];
  newThread?: NewCommentThread | null;
  defaultCurrent?: string | null;
  onCurrentChange?: (current: string | null, details: ChangeDetails) => void;
  picking?: boolean | undefined;
  defaultPicking?: boolean;
  onPickingChange?: (picking: boolean, details: ChangeDetails) => void;
  onPick?: (target: CommentTarget, details: ChangeDetails) => void;
};

export type Render = (props: CommentLayerContract, container: HTMLElement) => () => void;

export const layerThreads: readonly CommentLayerThread[] = [
  { id: "stand-out", target: "late", comments: [{ author: "Maya Chen" }] },
  { id: "check", target: "paid", unread: true, comments: [{ author: "Ben Ito" }] },
];

const parts = <E extends HTMLElement>(root: Element, name: string) => [
  ...root.querySelectorAll<E>(`.culmen-comment-layer__${name}`),
];

const part = (root: Element, name: string) => parts(root, name)[0]!;

const targetsIn = (root: Element) => [
  ...root.querySelectorAll<HTMLElement>("[data-comment-target]"),
];

const pinNames = (root: Element) =>
  parts(root, "pin").map((pin) => pin.querySelector(".culmen-visually-hidden")!.textContent);

const boxOf = (element: Element) => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return [left, top, width, height].map(Math.round);
};

const addScrolledTarget = (root: Element) => {
  const scroller = document.createElement("div");
  scroller.style.cssText = "block-size: 50px; overflow: auto";
  const added = document.createElement("div");
  added.dataset.commentTarget = "added";
  added.dataset.commentLabel = "Added";
  added.style.cssText = "block-size: 100px; margin-block-end: 200px";
  scroller.append(added);
  part(root, "content").append(scroller);
  return scroller;
};

export function describeCommentLayer(render: Render, { scripted = true } = {}) {
  const mount = describeStatic<typeof spec, CommentLayerContract>(spec, render);

  describe("CommentLayer", () => {
    test("names each pin by who wrote the comment and what it is about", () => {
      expect(pinNames(mount())).toEqual([
        "Comment by Maya Chen on Late figure",
        "Unread comment by Ben Ito on Paid figure",
      ]);
    });

    test("outlines only the target of the current thread", () => {
      const outlines = parts(mount(), "mark").map((mark) => getComputedStyle(mark).outlineStyle);
      expect(outlines).toEqual(["solid", "none"]);
    });

    test("shows a focus ring on a pin and the name of a focused target", () => {
      const root = mount();
      const pin = part(root, "pin");
      pin.focus({ focusVisible: true });
      expect(getComputedStyle(pin).outlineStyle).toBe("solid");
      const pick = part(root, "pick");
      expect(getComputedStyle(part(pick, "label")).display).toBe("none");
      pick.focus({ focusVisible: true });
      expect(getComputedStyle(pick).outlineStyle).toBe("solid");
      expect(getComputedStyle(part(pick, "label")).display).toBe("block");
    });

    test.runIf(server.browser === "chromium")(
      "keeps the outline of the current target in forced colors",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const mark = getComputedStyle(part(mount(), "mark"));
          expect(mark.outlineStyle).toBe("solid");
          expect(mark.outlineColor).not.toBe("rgba(0, 0, 0, 0)");
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );
  });

  describe.runIf(scripted)("CommentLayer behavior", () => {
    test("keeps each mark on its target when the content changes", async () => {
      const root = mount();
      const [late, paid] = targetsIn(root);
      const [first, second] = parts(root, "mark");
      await expect.poll(() => boxOf(second!)).toEqual(boxOf(paid!));
      late!.style.blockSize = "12rem";
      await expect.poll(() => boxOf(second!)).toEqual(boxOf(paid!));
      expect(boxOf(first!)).toEqual(boxOf(late!));
      expect(boxOf(first!)[3]).toBe(192);
    });

    test("takes a mark away with its target and brings it back", async () => {
      const root = mount();
      const [late] = targetsIn(root);
      await expect.poll(() => parts(root, "mark").length).toBe(2);
      late!.hidden = true;
      await expect.poll(() => pinNames(root)).toHaveLength(1);
      late!.hidden = false;
      await expect.poll(() => pinNames(root)).toHaveLength(2);
    });

    test("cuts a mark off where its target has scrolled out of view", async () => {
      const root = mount();
      const scroller = addScrolledTarget(root);
      const pick = () =>
        parts(root, "pick").find((one) => one.getAttribute("aria-label") === "Comment on Added");
      await expect.poll(() => pick()?.getBoundingClientRect().height).toBe(50);
      scroller.scrollTop = 80;
      await expect.poll(() => pick()!.getBoundingClientRect().height).toBe(20);
      scroller.scrollTop = 150;
      await expect.poll(() => pick()!.hasAttribute("data-hidden")).toBe(true);
      pick()!.focus();
      await expect.poll(() => pick()!.hasAttribute("data-hidden")).toBe(false);
      scroller.remove();
    });

    test("keeps the focus on a pin whose target scrolls away, and scrolls back to it", async () => {
      const root = mount({
        picking: false,
        threads: [{ id: "added", target: "added", comments: [{ author: "Maya Chen" }] }],
      });
      const scroller = addScrolledTarget(root);
      await expect.poll(() => parts(root, "pin").length).toBe(1);
      const pin = part(root, "pin");
      const mark = part(root, "mark");
      pin.focus();
      scroller.scrollTop = 150;
      await expect.poll(() => mark.hasAttribute("data-hidden")).toBe(true);
      expect(document.activeElement).toBe(pin);
      expect(getComputedStyle(mark).opacity).toBe("0");
      pin.blur();
      pin.focus();
      await expect.poll(() => mark.hasAttribute("data-hidden")).toBe(false);
      scroller.remove();
    });

    test("scrolls the area of a target with the wheel while picking", async () => {
      const root = mount();
      const scroller = addScrolledTarget(root);
      const pick = () => parts(root, "pick")[2];
      await expect.poll(() => pick()?.getBoundingClientRect().height).toBe(50);
      const turn = (deltaY: number) =>
        pick()!.dispatchEvent(new WheelEvent("wheel", { deltaY, bubbles: true, cancelable: true }));
      expect(turn(30)).toBe(false);
      expect(scroller.scrollTop).toBe(30);
      scroller.scrollTop = 0;
      expect(turn(-30)).toBe(true);
      scroller.remove();
    });

    test.each(["{Enter}", " "])("opens and closes a thread from its pin with %j", async (key) => {
      const onCurrentChange = vi.fn();
      const root = mount({ picking: false, defaultCurrent: null, onCurrentChange });
      const [, pin] = parts(root, "pin");
      pin!.focus();
      await userEvent.keyboard(key);
      expect(onCurrentChange.mock.calls[0]![0]).toBe("check");
      expect(onCurrentChange.mock.calls[0]![1]).toMatchObject({
        reason: "item-press",
        source: "keyboard",
      });
      expect(pin!.getAttribute("aria-pressed")).toBe("true");
      await userEvent.keyboard(key);
      expect(onCurrentChange.mock.calls[1]![0]).toBeNull();
    });

    test("gives a resolved thread a pin only while it is current", () => {
      const threads = layerThreads.map((thread) => ({ ...thread, resolved: true }));
      const root = mount({ threads, defaultCurrent: "check" });
      expect(pinNames(root)).toEqual(["Unread comment by Ben Ito on Paid figure"]);
    });

    test("outlines the target of a new thread", () => {
      const root = mount({
        threads: [],
        newThread: { id: "new", target: "paid" },
      });
      expect(parts(root, "mark").map((mark) => mark.hasAttribute("data-current"))).toEqual([true]);
      expect(parts(root, "pin")).toEqual([]);
    });

    test("picks the innermost target under the pointer, and nothing in the app runs", async () => {
      const onPick = vi.fn();
      const onPickingChange = vi.fn();
      const pressed = vi.fn();
      const root = mount({ picking: undefined, defaultPicking: true, onPick, onPickingChange });
      const [late] = targetsIn(root);
      const inner = document.createElement("button");
      inner.textContent = "Inside";
      inner.dataset.commentTarget = "inner";
      inner.dataset.commentLabel = "Inner button";
      inner.addEventListener("click", pressed);
      late!.append(inner);
      await expect.poll(() => parts(root, "pick").length).toBe(3);
      await expect.poll(() => boxOf(parts(root, "pick")[1]!)).toEqual(boxOf(inner));
      parts(root, "pick")[0]!.focus({ focusVisible: true });
      await userEvent.hover(parts(root, "pick")[0]!, { position: { x: 300, y: 2 } });
      const { left, top, width, height } = inner.getBoundingClientRect();
      const hit = document.elementFromPoint(left + width / 2, top + height / 2);
      expect(hit?.closest(".culmen-comment-layer__pick")).toBe(parts(root, "pick")[1]);
      await userEvent.click(hit!);
      expect(pressed).not.toHaveBeenCalled();
      expect(onPick.mock.calls[0]![0]).toEqual({ id: "inner", label: "Inner button" });
      expect(onPickingChange.mock.calls[0]![0]).toBe(false);
      await expect.poll(() => parts(root, "picks").length).toBe(0);
      inner.remove();
    });

    test("follows a target while an animation moves it", async () => {
      const root = mount();
      const [late] = targetsIn(root);
      await expect.poll(() => boxOf(part(root, "mark"))).toEqual(boxOf(late!));
      const start = boxOf(late!)[0]!;
      late!.style.transition = "translate 20s linear";
      late!.getBoundingClientRect();
      late!.style.translate = "400px 0";
      await expect.poll(() => boxOf(part(root, "mark"))[0]).toBeGreaterThan(start + 5);
      expect(boxOf(late!)[0]).toBeLessThan(start + 400);
      late!.getAnimations()[0]!.finish();
      await expect.poll(() => boxOf(part(root, "mark"))[0]).toBe(start + 400);
    });

    test("stands on its targets when the layer scrolls, has a border or is scaled", async () => {
      const root = mount();
      root.style.cssText = "border: 10px solid; block-size: 60px; overflow: auto; scale: 0.5";
      root.scrollTop = 20;
      const [late] = targetsIn(root);
      await expect.poll(() => boxOf(part(root, "mark"))).toEqual(boxOf(late!));
    });

    test("puts the pins of two targets with the same corner side by side", async () => {
      const root = mount();
      const [late, paid] = targetsIn(root);
      late!.style.margin = "0";
      paid!.style.margin = "0";
      paid!.style.marginBlockStart = `-${late!.offsetHeight}px`;
      await expect
        .poll(() => {
          const [one, other] = parts(root, "pin").map((pin) => pin.getBoundingClientRect());
          return one!.left - other!.right;
        })
        .toBeGreaterThanOrEqual(0);
    });

    test("opens the name of a target toward the middle, also right to left", async () => {
      for (const direction of ["ltr", "rtl"]) {
        const root = mount();
        root.dir = direction;
        const [late, paid] = targetsIn(root);
        late!.style.cssText = "inline-size: 40px; margin-inline-start: 0";
        paid!.style.cssText = "inline-size: 40px; margin-inline-start: calc(100% - 40px)";
        const picks = parts(root, "pick");
        await expect.poll(() => boxOf(picks[1]!)).toEqual(boxOf(paid!));
        const edges = root.getBoundingClientRect();
        for (const pick of picks) {
          pick.focus({ focusVisible: true });
          const name = part(pick, "label").getBoundingClientRect();
          expect(name.left).toBeGreaterThanOrEqual(edges.left);
          expect(name.right).toBeLessThanOrEqual(edges.right);
        }
      }
    });

    test("moves the focus on when the focused target goes away", async () => {
      const root = mount();
      const [late] = targetsIn(root);
      await expect.poll(() => part(root, "pick").tabIndex).toBe(0);
      part(root, "pick").focus();
      late!.style.visibility = "hidden";
      await expect
        .poll(() => document.activeElement?.getAttribute("aria-label"))
        .toBe("Comment on Paid figure");
      expect((document.activeElement as HTMLElement).tabIndex).toBe(0);
    });

    test("picks with the keyboard alone", async () => {
      const onPick = vi.fn((_: CommentTarget, details: ChangeDetails) => details.cancel());
      const root = mount({ onPick });
      const picks = parts(root, "pick");
      await expect.poll(() => picks.map((pick) => pick.tabIndex)).toEqual([0, -1]);
      picks[0]!.focus();
      await userEvent.keyboard("{ArrowDown}");
      expect(document.activeElement).toBe(picks[1]);
      expect(picks.map((pick) => pick.tabIndex)).toEqual([-1, 0]);
      await userEvent.keyboard("{ArrowRight}{Home}");
      expect(document.activeElement).toBe(picks[0]);
      await userEvent.keyboard("{End}{Enter}");
      expect(onPick.mock.calls[0]![0]).toEqual({ id: "paid", label: "Paid figure" });
      expect(onPick.mock.calls[0]![1]).toMatchObject({
        reason: "item-press",
        source: "keyboard",
      });
      expect(parts(root, "picks")).toHaveLength(1);
    });

    test("places a thread beside the target it names", () => {
      const root = mount();
      const [late] = targetsIn(root);
      const places = createCommentPlaces(() => root);
      expect(places.boxOf("stand-out", "late")?.top).toBe(late!.getBoundingClientRect().top);
      expect(places.boxOf("general")).toBeNull();
    });
  });
}
