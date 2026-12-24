import "@culmen/css/media-viewer.css";
import { describeMediaViewer } from "@culmen/conformance/media-viewer";
import type { MediaItem } from "@culmen/core";
import { Activity, Profiler, StrictMode } from "react";
import { expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { mount, mountWith } from "../story-support/mount.tsx";
import { MediaViewer } from "./media-viewer.tsx";

describeMediaViewer((props, container) => {
  const { class: className, ...rest } = props;
  return mount(<MediaViewer {...rest} className={className} />, container);
});

const picture = (color: string) =>
  `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='40'%3E%3Crect width='80' height='40' fill='${color}'/%3E%3C/svg%3E`;

const pictures = (): MediaItem[] => [
  { id: "a", src: picture("navy"), alt: "Navy" },
  { id: "b", src: picture("teal"), alt: "Teal" },
];

test("renders nothing while a file loads or plays, and keeps the media for equal items", async () => {
  const container = document.body.appendChild(document.createElement("div"));
  let commits = 0;
  const { dispose, set } = mountWith(
    [{ id: "c", src: "/missing.webm", alt: "Clip", type: "video" } as MediaItem],
    (items) => (
      <Profiler id="viewer" onRender={() => (commits += 1)}>
        <MediaViewer aria-label="Media" items={items} />
      </Profiler>
    ),
    container,
  );
  await expect.poll(() => container.querySelector(".culmen-media-viewer__error")).not.toBeNull();
  set(pictures());
  const image = container.querySelector("img")!;
  await expect.poll(() => image.naturalWidth).toBe(80);
  const before = commits;
  for (const type of ["loadedmetadata", "progress", "timeupdate", "load"])
    image.dispatchEvent(new Event(type));
  const at = { pointerType: "touch", isPrimary: true, bubbles: true } as const;
  const stage = container.querySelector(".culmen-media-viewer__stage")!;
  stage.dispatchEvent(new PointerEvent("pointerdown", { ...at, clientX: 9, clientY: 9 }));
  stage.dispatchEvent(new PointerEvent("pointerup", { ...at, clientX: 9, clientY: 200 }));
  expect(commits - before).toBe(0);
  set(pictures());
  expect(container.querySelector("img")).toBe(image);
  dispose();
  container.remove();
});

test("shows its item again when the app refuses a step", async () => {
  const onValueChange = vi.fn((_: string, details: { cancel(): void }) => details.cancel());
  const dispose = mount(
    <MediaViewer aria-label="Media" items={pictures()} onValueChange={onValueChange} />,
    document.body,
  );
  await userEvent.click(document.querySelector(".culmen-media-viewer__next")!);
  expect(onValueChange).toHaveBeenCalledOnce();
  expect(document.querySelector("img")!.alt).toBe("Navy");
  dispose();
});

test("keeps its place under StrictMode after it was hidden", async () => {
  const { dispose, set } = mountWith<"visible" | "hidden">(
    "visible",
    (mode) => (
      <StrictMode>
        <Activity mode={mode}>
          <MediaViewer aria-label="Media" items={pictures()} />
        </Activity>
      </StrictMode>
    ),
    document.body,
  );
  await userEvent.click(document.querySelector(".culmen-media-viewer__next")!);
  set("hidden");
  set("visible");
  expect(document.querySelector("img")!.alt).toBe("Teal");
  expect(document.querySelector(".culmen-media-viewer__error")).toBeNull();
  dispose();
});
