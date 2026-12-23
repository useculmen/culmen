import type { ChangeDetails, MediaItem } from "@culmen/core";
import spec from "@culmen/core/specs/media-viewer";
import { describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { renderMarkup } from "./markup.ts";
import { describeStatic, type StaticContract } from "./static.ts";

export interface MediaViewerContract extends StaticContract<typeof spec> {
  "aria-label": string;
  items: readonly MediaItem[];
  defaultValue?: string;
  onValueChange?: (id: string, details: ChangeDetails) => void;
}

export type Render = (props: MediaViewerContract, container: HTMLElement) => () => void;

const drawing = (color: string) =>
  `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='800' height='400'%3E%3Crect width='800' height='400' fill='${color}'/%3E%3C/svg%3E`;

const items: readonly MediaItem[] = [
  { id: "chart", src: drawing("navy"), alt: "Uploads rise after the launch", name: "Launch chart" },
  { id: "sketch", src: drawing("teal"), alt: "A sketch of the retry" },
  { id: "clip", src: "/missing.webm", alt: "The upload retries", type: "video" },
];

export const renderMediaViewerMarkup: Render = ({ class: name }, container) =>
  renderMarkup(spec)(name === undefined ? {} : { class: name }, container);

const parts = (root: HTMLElement) => ({
  root,
  button: (name: string) => root.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`)!,
  media: () => root.querySelector<HTMLElement>(".culmen-media-viewer__media"),
  stage: root.querySelector<HTMLElement>(".culmen-media-viewer__stage")!,
  caption: () => root.querySelector("[role=status]")!.textContent,
});

export function describeMediaViewer(render: Render, { scripted = true } = {}) {
  const mount = describeStatic<typeof spec, MediaViewerContract>(
    spec,
    render,
    {
      "aria-label": "Photos",
      items: [
        {
          id: "chart",
          src: "/launch-chart.webp",
          alt: "Uploads rise after the launch",
          name: "Launch chart",
        },
        { id: "sketch", src: "/sketch.webp", alt: "A sketch of the retry" },
      ],
    },
    renderMediaViewerMarkup,
  );

  describe.runIf(scripted)("MediaViewer behavior", () => {
    test("steps by button and keeps focus when a button goes away", async () => {
      const onValueChange = vi.fn();
      const { button, media, caption } = parts(mount({ items: items.slice(0, 2), onValueChange }));
      expect(caption()).toBe("Launch chart1 of 2");
      await userEvent.click(button("Next"));
      expect(onValueChange.mock.calls.map(([id]) => id)).toEqual(["sketch"]);
      expect(caption()).toBe("A sketch of the retry2 of 2");
      expect(media()!.getAttribute("alt")).toBe("A sketch of the retry");
      expect(document.activeElement).toBe(button("Previous"));
      await userEvent.keyboard("{ArrowLeft}");
      expect(caption()).toBe("Launch chart1 of 2");
    });

    test("leaves the arrow keys to a text field among the actions", async () => {
      const { root, caption } = parts(mount({ items }));
      const field = document.createElement("input");
      field.value = "Name";
      root.querySelector(".culmen-media-viewer__actions")!.append(field);
      field.focus();
      field.setSelectionRange(2, 2);
      await userEvent.keyboard("{ArrowRight}");
      expect(caption()).toBe("Launch chart1 of 3");
      expect(field.selectionStart).toBe(3);
    });

    test("zooms in to scroll with the keyboard, and shows the next image whole", async () => {
      const { button, stage, media, root } = parts(mount({ items }));
      await expect.poll(() => (media() as HTMLImageElement).naturalWidth).toBe(800);
      const fitted = media()!.getBoundingClientRect().width;
      await userEvent.click(button("Zoom in"));
      expect(media()!.getBoundingClientRect().width).toBeGreaterThan(fitted * 1.9);
      expect(stage.getAttribute("role")).toBe("region");
      expect(stage.scrollLeft).toBeGreaterThan(0);
      stage.focus();
      await userEvent.keyboard("{End}");
      expect(root.querySelector("[role=status]")!.textContent).toContain("1 of 3");
      await userEvent.click(button("Next"));
      expect(stage.hasAttribute("tabindex")).toBe(false);
      expect(button("Zoom in").getAttribute("aria-pressed")).toBe("false");
    });

    test("waits without an item, and has nothing to zoom", () => {
      const { stage, button, media } = parts(mount({ items: [] }));
      expect(media()).toBeNull();
      expect(stage.hasAttribute("tabindex")).toBe(false);
      expect(button("Zoom in").disabled).toBe(true);
    });

    test("says when a video does not load, and offers no zoom for it", async () => {
      const { root, button } = parts(mount({ items, defaultValue: "clip" }));
      expect(button("Zoom in")).toBeNull();
      await expect
        .poll(() => root.querySelector(".culmen-media-viewer__error")?.textContent)
        .toBe("The upload retries does not load");
    });

    test("steps on a sideways swipe and not on a scroll", () => {
      const onValueChange = vi.fn();
      const { stage } = parts(mount({ items, onValueChange }));
      const swipe = (x: number, y: number) => {
        const at = { pointerType: "touch", isPrimary: true, bubbles: true } as const;
        stage.dispatchEvent(new PointerEvent("pointerdown", { ...at, clientX: 200, clientY: 200 }));
        stage.dispatchEvent(
          new PointerEvent("pointerup", { ...at, clientX: 200 + x, clientY: 200 + y }),
        );
      };
      swipe(-20, -120);
      expect(onValueChange).not.toHaveBeenCalled();
      swipe(-120, 10);
      expect(onValueChange.mock.calls.map(([id]) => id)).toEqual(["sketch"]);
    });
  });
}
