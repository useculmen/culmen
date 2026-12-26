import type { WhiteboardContent, WhiteboardItem } from "@culmen/core/engines/whiteboard";
import { expect, test } from "vitest";
import { commands, page } from "vitest/browser";

const across = 40;
const steps = 30;

const notes = (count: number): WhiteboardContent<WhiteboardItem> => ({
  version: 1,
  objects: Array.from({ length: count }, (_, index) => ({
    id: `note-${index}`,
    kind: "note",
    order: `a${String(index).padStart(4, "0")}V`,
    x: (index % across) * 200,
    y: Math.floor(index / across) * 200,
    width: 176,
    height: 176,
    text: `Note ${index} with a few words`,
    color: "yellow",
  })),
});

export interface WhiteboardSpeedProps {
  defaultBoard: WhiteboardContent<WhiteboardItem>;
  defaultView: { x: number; y: number; zoom: number };
}

const middle = (values: readonly number[]) =>
  values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)]!;

const nextFrame = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

const measure = async (act: (step: number) => void) => {
  const times: number[] = [];
  for (let step = 0; step < steps; step += 1) {
    await nextFrame();
    const start = performance.now();
    act(step);
    await nextFrame();
    times.push(performance.now() - start);
  }
  return middle(times);
};

export function describeWhiteboardSpeed(
  render: (props: WhiteboardSpeedProps, container: HTMLElement) => () => void,
) {
  test("moving about and dragging stay quick on a board of 1,000 notes", async ({ annotate }) => {
    await page.viewport(1280, 800);
    document.body.classList.add("culmen");
    const host = document.body.appendChild(document.createElement("div"));
    host.style.blockSize = "50rem";
    const dispose = render(
      { defaultBoard: notes(1000), defaultView: { x: 0, y: 0, zoom: 0.6 } },
      host,
    );
    const mounted = () => host.querySelectorAll("[data-object]");
    await expect.poll(() => mounted().length).toBeGreaterThan(150);
    const surface = host.querySelector<HTMLElement>(".culmen-whiteboard__surface")!;
    await commands.throttleCPU(4);
    const pan = await measure(() =>
      surface.dispatchEvent(
        new WheelEvent("wheel", { deltaY: 40, bubbles: true, cancelable: true }),
      ),
    );
    const object = host.ownerDocument
      .elementsFromPoint(640, 400)
      .find((element) => element.matches("[data-object]"))!;
    const { x, y } = object.getBoundingClientRect();
    const pointer = (type: string, by: number) =>
      object.dispatchEvent(
        new PointerEvent(type, {
          clientX: x + 20 + by,
          clientY: y + 20 + by,
          pointerId: 1,
          pointerType: "mouse",
          isPrimary: true,
          button: 0,
          buttons: 1,
          bubbles: true,
          cancelable: true,
        }),
      );
    pointer("pointerdown", 0);
    const drag = await measure((step) => pointer("pointermove", 10 + 3 * step));
    expect(object.hasAttribute("data-dragging")).toBe(true);
    const drop = await measure((step) => step === 0 && pointer("pointerup", 100));
    (object as HTMLElement).focus();
    const nudge = await measure(() =>
      object.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "ArrowRight",
          altKey: true,
          bubbles: true,
          cancelable: true,
        }),
      ),
    );
    await commands.throttleCPU(1);
    const count = mounted().length;
    dispose();
    host.remove();
    await annotate(
      `${count} of 1,000 notes drawn, CPU slowed 4 times: pan ${pan.toFixed(1)} ms, drag ${drag.toFixed(1)} ms, move by key ${nudge.toFixed(1)} ms, idle ${drop.toFixed(1)} ms`,
    );
    expect(count).toBeLessThan(500);
    expect(pan).toBeLessThan(100);
    expect(drag).toBeLessThan(100);
  });

  test.for([1000, 5000])(
    "a board with %i notes in view stays quick",
    async (count, { annotate }) => {
      await page.viewport(1280, 800);
      document.body.classList.add("culmen");
      const host = document.body.appendChild(document.createElement("div"));
      host.style.blockSize = "50rem";
      const zoom = 0.03 * (count === 1000 ? 4 : 1);
      const dispose = render(
        { defaultBoard: notes(count), defaultView: { x: 100, y: 10, zoom } },
        host,
      );
      await expect.poll(() => host.querySelector("[data-picture]")).not.toBeNull();
      const surface = host.querySelector<HTMLElement>(".culmen-whiteboard__surface")!;
      const frame = surface.getBoundingClientRect();
      const at = { x: frame.x + 100 + 1000 * zoom + 2, y: frame.y + 10 + 1000 * zoom + 2 };
      const pointer = (type: string, by: number) =>
        surface.dispatchEvent(
          new PointerEvent(type, {
            clientX: at.x + by,
            clientY: at.y + by,
            pointerId: 1,
            pointerType: "mouse",
            isPrimary: true,
            button: 0,
            buttons: 1,
            bubbles: true,
            cancelable: true,
          }),
        );
      await commands.throttleCPU(4);
      const pan = await measure(() =>
        surface.dispatchEvent(
          new WheelEvent("wheel", { deltaY: 1, bubbles: true, cancelable: true }),
        ),
      );
      pointer("pointerdown", 0);
      const drag = await measure((step) => pointer("pointermove", 10 + 3 * step));
      expect(host.querySelector(".culmen-whiteboard__selection[data-dragging]")).not.toBeNull();
      pointer("pointerup", 100);
      const drop = await measure(() => undefined);
      const nudge = await measure(() =>
        host.querySelector("[data-object]")!.dispatchEvent(
          new KeyboardEvent("keydown", {
            key: "ArrowRight",
            altKey: true,
            bubbles: true,
            cancelable: true,
          }),
        ),
      );
      await commands.throttleCPU(1);
      const drawn = host.querySelectorAll("[data-object]").length;
      dispose();
      host.remove();
      await annotate(
        `${count} notes in view, CPU slowed 4 times: pan ${pan.toFixed(1)} ms, drag ${drag.toFixed(1)} ms, move by key ${nudge.toFixed(1)} ms, idle ${drop.toFixed(1)} ms`,
      );
      expect(drawn).toBeLessThan(3);
      expect(pan).toBeLessThan(100);
      expect(drag).toBeLessThan(100);
    },
  );
}
