import "@culmen/css/image-cropper.css";
import { describeImageCropper } from "@culmen/conformance/image-cropper";
import { cropperPicture } from "@culmen/conformance/image-cropper-fixture";
import { Profiler, StrictMode, useState } from "react";
import { afterEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { mount, mountWith } from "../story-support/mount.tsx";
import { ImageCropper } from "./image-cropper.tsx";
import type { ImageCropperProps } from "./types.ts";

describeImageCropper(({ class: className, ...props }, container) =>
  mount(<ImageCropper {...props} className={className} />, container),
);

const disposers: (() => void)[] = [];

afterEach(() => {
  for (const dispose of disposers.splice(0)) dispose();
});

const photo = { label: "Photo", src: cropperPicture, alt: "Mountains" };
const start = { x: 100, y: 100, width: 200, height: 200 };

const find = (part: string) =>
  document.querySelector<HTMLElement>(`.culmen-image-cropper__${part}`)!;
const loaded = () =>
  expect
    .poll(() => document.querySelector(".culmen-image-cropper")!.hasAttribute("data-loading"))
    .toBe(false);
const left = () => find("selection").getBoundingClientRect().left;

const press = (type: string, x: number, y: number) =>
  find("selection").dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      pointerId: 1,
      isPrimary: true,
      pointerType: "mouse",
      buttons: type === "pointerup" ? 0 : 1,
      clientX: x,
      clientY: y,
    }),
  );
const frame = () => new Promise(requestAnimationFrame);

const drag = async (steps: number) => {
  const box = find("selection").getBoundingClientRect();
  const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
  press("pointerdown", x, y);
  press("pointermove", x + 8, y);
  await frame();
  return {
    move: async () => {
      for (let step = 1; step <= steps; step++) {
        press("pointermove", x + 8 + step, y);
        await frame();
      }
    },
    drop: () => press("pointerup", x + 8 + steps, y),
  };
};

test("moves the selection with the pointer and draws nothing in React", async () => {
  const draw = vi.fn();
  const change = vi.fn();
  disposers.push(
    mount(
      <Profiler id="cropper" onRender={draw}>
        <ImageCropper {...photo} defaultCrop={start} onCropChange={change} />
      </Profiler>,
      document.body,
    ),
  );
  await loaded();
  const before = left();
  const { move, drop } = await drag(10);
  draw.mockClear();
  change.mockClear();
  await move();
  expect(change.mock.calls.length).toBeGreaterThan(5);
  expect(left()).toBeGreaterThan(before + 10);
  expect(draw).not.toHaveBeenCalled();
  drop();
});

test("goes back to the crop that the app keeps, and to where it was when refused", async () => {
  const Kept = () => {
    const [crop, setCrop] = useState(start);
    return (
      <>
        <ImageCropper {...photo} crop={crop} />
        <button onClick={() => setCrop({ ...start, x: 200 })}>Move</button>
      </>
    );
  };
  disposers.push(mount(<Kept />, document.body));
  await loaded();
  const before = left();
  find("selection").focus();
  await userEvent.keyboard("{Shift>}{ArrowRight}{/Shift}");
  expect(left()).toBe(before);
  [...document.querySelectorAll("button")].at(-1)!.click();
  await expect.poll(left).toBeGreaterThan(before);
  for (const dispose of disposers.splice(0)) dispose();

  disposers.push(
    mount(
      <ImageCropper
        {...photo}
        defaultCrop={start}
        onCropChange={(_, details) => details.cancel()}
      />,
      document.body,
    ),
  );
  await loaded();
  find("selection").focus();
  await userEvent.keyboard("{Shift>}{ArrowRight}{/Shift}");
  expect(left()).toBe(before);
});

test("fills the zoom slider to the zoom, in StrictMode too", async () => {
  disposers.push(
    mount(
      <StrictMode>
        <ImageCropper {...photo} shape="circle" />
      </StrictMode>,
      document.body,
    ),
  );
  await loaded();
  const zoom = document.querySelector<HTMLInputElement>("input[type=range]")!;
  const filled = () => zoom.style.getPropertyValue("--culmen-slider-percent");
  expect(filled()).toBe("0%");
  zoom.focus();
  await userEvent.keyboard("{End}");
  await expect.poll(filled).toBe("100%");
  expect(zoom.value).toBe("4");
});

test("an absent option keeps its default, and a new shape changes the frame", async () => {
  const absent: Record<string, undefined> = {
    shape: undefined,
    disabled: undefined,
    maxZoom: undefined,
  };
  const { dispose, set } = mountWith<Partial<ImageCropperProps>>(
    absent,
    (given) => <ImageCropper {...photo} {...given} />,
    document.body,
  );
  disposers.push(dispose);
  await loaded();
  const root = document.querySelector<HTMLElement>(".culmen-image-cropper")!;
  expect(document.querySelector<HTMLInputElement>("input")!.max).toBe("4");
  expect(document.querySelectorAll(".culmen-image-cropper__handle")).toHaveLength(8);
  set({ aspectRatio: 1 });
  expect(document.querySelectorAll(".culmen-image-cropper__handle")).toHaveLength(4);
  set({ shape: "circle" });
  expect(document.querySelectorAll(".culmen-image-cropper__handle")).toHaveLength(0);
  expect(root.dataset.shape).toBe("circle");
});
