import type { Attachment, ChangeDetails } from "@culmen/core";
import spec from "@culmen/core/specs/attachments";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";
import { picture } from "./file-preview.ts";
import { describeStatic, type StaticContract } from "./static.ts";

export interface AttachmentsContract extends StaticContract<typeof spec> {
  onOpen?: ((id: string) => void) | undefined;
  onRemove?: ((id: string, details: ChangeDetails) => void) | undefined;
  label?: string;
  removeLabel?: (name: string) => string;
}

const removed = expect.objectContaining({ reason: "remove-press" });

export type Render = (props: AttachmentsContract, container: HTMLElement) => () => void;

export type RenderLive = (
  props: AttachmentsContract & { attachments: readonly Attachment[] },
  container: HTMLElement,
) => { update: (attachments: readonly Attachment[]) => void; dispose: () => void };

export const attachmentsFixture: readonly Attachment[] = [
  { id: "brief", name: "design-brief.pdf", size: 184_000, type: "application/pdf" },
  {
    id: "chart",
    name: "retry-chart.png",
    size: 1_200_000,
    type: "image/png",
    status: "uploading",
    progress: 0.4,
  },
  {
    id: "log",
    name: "server.log",
    size: 2_400_000,
    type: "text/plain",
    status: "failed",
    error: "Upload interrupted",
  },
];

const host = () => {
  const element = document.createElement("main");
  element.style.cssText = "inline-size: 20rem; background: var(--culmen-color-bg-canvas)";
  document.body.append(element);
  return element;
};

const items = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLElement>(".culmen-attachments__item"),
];

const removeButtons = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLButtonElement>(".culmen-attachments__remove"),
];

const uploading = (id: string, name: string): Attachment => ({
  id,
  name,
  size: 1000,
  type: "",
  status: "uploading",
  progress: 0.1,
});

const drawing = (id: string): Attachment => ({
  ...uploading(id, `${id}.svg`),
  preview: new File(['<svg xmlns="http://www.w3.org/2000/svg"/>'], `${id}.svg`, {
    type: "image/svg+xml",
  }),
});

export function describeAttachments(render: Render, renderLive?: RenderLive) {
  const mount = describeStatic(spec, render, { onRemove: () => {} });
  const disposers: (() => void)[] = [];
  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
  });

  const live = (
    props: Partial<AttachmentsContract> = {},
    attachments: readonly Attachment[] = attachmentsFixture,
  ) => {
    const element = host();
    const handle = renderLive!({ onRemove: () => {}, ...props, attachments }, element);
    disposers.push(handle.dispose);
    const root = element.querySelector<HTMLElement>(".culmen-attachments")!;
    return { root, update: handle.update, region: root.querySelector(".culmen-live-region")! };
  };

  describe("Attachments", () => {
    test("is a list named Attachments with one item per file", () => {
      const list = mount().querySelector("ul")!;
      expect(list.getAttribute("role")).toBe("list");
      expect(list.getAttribute("aria-label")).toBe("Attachments");
      expect(
        items(list).map((item) => item.querySelector(".culmen-attachments__name")!.textContent),
      ).toEqual(attachmentsFixture.map((attachment) => attachment.name));
    });

    test("says each file's size or upload state in words, not only with color", () => {
      expect(
        items(mount()).map((item) => [
          item.dataset.status,
          item.querySelector(".culmen-attachments__meta")!.textContent,
        ]),
      ).toEqual([
        ["ready", "184 kB"],
        ["uploading", "Uploading, 40%"],
        ["failed", "Upload interrupted"],
      ]);
    });

    test("shows a progress bar named by its file only while it uploads", () => {
      const root = mount();
      const bars = [...root.querySelectorAll("progress")];
      expect(bars).toHaveLength(1);
      expect(bars[0]!.closest("li")!.dataset.status).toBe("uploading");
      expect(bars[0]!.value).toBe(0.4);
      expect(document.getElementById(bars[0]!.getAttribute("aria-labelledby")!)!.textContent).toBe(
        "retry-chart.png",
      );
    });

    test("names each remove button after its file", () => {
      expect(removeButtons(mount()).map((button) => button.getAttribute("aria-label"))).toEqual(
        attachmentsFixture.map((attachment) => `Remove ${attachment.name}`),
      );
    });

    test("disables every remove button when disabled", () => {
      expect(removeButtons(mount({ disabled: true })).every((button) => button.disabled)).toBe(
        true,
      );
    });

    test("keeps remove buttons at least 24 by 24 CSS pixels", () => {
      for (const button of removeButtons(mount())) {
        const { width, height } = button.getBoundingClientRect();
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
      }
    });

    test("cuts a long name short and keeps the remove button inside the item at 320 px", () => {
      const root = mount({}, host());
      const [item] = items(root);
      const name = item!.querySelector<HTMLElement>(".culmen-attachments__name")!;
      name.textContent = `${"quarterly-retry-report-".repeat(8)}final.pdf`;
      const remove = item!.querySelector(".culmen-attachments__remove")!.getBoundingClientRect();
      const box = item!.getBoundingClientRect();
      expect(name.scrollWidth).toBeGreaterThan(name.clientWidth);
      expect(box.right).toBeLessThanOrEqual(root.getBoundingClientRect().right);
      expect(remove.right).toBeLessThanOrEqual(box.right);
      expect(remove.width).toBeGreaterThanOrEqual(24);
    });

    test("wraps items onto more lines instead of overflowing", () => {
      const root = mount({}, host());
      const list = root.querySelector("ul")!;
      expect(list.scrollWidth).toBeLessThanOrEqual(list.clientWidth);
      expect(new Set(items(root).map((item) => item.offsetTop)).size).toBeGreaterThan(1);
    });

    test("holds an empty live region at rest", () => {
      const region = mount().querySelector(".culmen-live-region")!;
      expect(region.hasAttribute("aria-live")).toBe(true);
      expect(region.textContent).toBe("");
    });

    test.runIf(server.browser === "chromium")(
      "keeps each item's edge and the progress bar visible in forced colors",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const root = mount();
          for (const element of [...items(root), root.querySelector("progress")!]) {
            const style = getComputedStyle(element);
            const edge =
              element.localName === "progress"
                ? [style.outlineStyle, style.outlineColor]
                : [style.borderTopStyle, style.borderTopColor];
            expect(edge[0]).toBe("solid");
            expect(edge[1]).not.toBe("rgba(0, 0, 0, 0)");
          }
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );
  });

  describe.runIf(renderLive)("Attachments behavior", () => {
    test("opens a file that is ready, and still removes it", async () => {
      const onOpen = vi.fn();
      const onRemove = vi.fn();
      const { root } = live({ onOpen, onRemove });
      const buttons = [...root.querySelectorAll(".culmen-attachments__open")];
      expect(buttons.map((button) => button.getAttribute("aria-label"))).toEqual([
        "Open design-brief.pdf",
      ]);
      await userEvent.click(root.querySelector(".culmen-attachments__meta")!, { force: true });
      expect(onOpen.mock.calls).toEqual([["brief"]]);
      await userEvent.click(removeButtons(root)[0]!);
      expect(onRemove.mock.calls).toEqual([["brief", removed]]);
      expect(onOpen).toHaveBeenCalledOnce();
    });

    test("shows no remove button without onRemove", () => {
      expect(removeButtons(live({ onRemove: undefined }).root)).toEqual([]);
    });

    test("takes its list label and remove labels from props", () => {
      const { root } = live({ label: "Files to send", removeLabel: (name) => `Drop ${name}` });
      expect(root.querySelector("ul")!.getAttribute("aria-label")).toBe("Files to send");
      expect(removeButtons(root)[0]!.getAttribute("aria-label")).toBe("Drop design-brief.pdf");
    });

    test("reports the file to remove and moves focus to the next file, then the previous", async () => {
      const onRemove = vi.fn();
      let current = attachmentsFixture;
      const handle = live({ onRemove });
      onRemove.mockImplementation((id: string) => {
        current = current.filter((attachment) => attachment.id !== id);
        handle.update(current);
      });
      await userEvent.click(removeButtons(handle.root)[1]!);
      expect(onRemove).toHaveBeenLastCalledWith("chart", removed);
      expect(document.activeElement?.getAttribute("aria-label")).toBe("Remove server.log");
      await userEvent.keyboard("{Enter}");
      expect(onRemove).toHaveBeenLastCalledWith("log", removed);
      expect(document.activeElement?.getAttribute("aria-label")).toBe("Remove design-brief.pdf");
      await userEvent.keyboard("{Enter}");
      expect(onRemove).toHaveBeenLastCalledWith("brief", removed);
      expect(handle.root.querySelector("ul")).toBeNull();
      expect(handle.root.contains(document.activeElement)).toBe(false);
    });

    test("leaves focus alone when a file goes after its removal was refused", async () => {
      const onRemove = vi.fn((_id: string, details: ChangeDetails) => details.cancel());
      const { root, update } = live({ onRemove });
      await userEvent.click(removeButtons(root)[1]!);
      const other = removeButtons(root)[0]!;
      other.focus();
      update(attachmentsFixture.filter(({ id }) => id !== "chart"));
      expect(document.activeElement).toBe(other);
    });

    test("announces once when an upload finishes or fails, and not on progress, add or remove", () => {
      const { region, update } = live({}, [uploading("a", "a.txt"), uploading("b", "b.txt")]);
      const text = () => [...region.children].map((message) => message.textContent);
      update([{ ...uploading("a", "a.txt"), progress: 0.6 }, uploading("b", "b.txt")]);
      update([uploading("a", "a.txt"), uploading("b", "b.txt"), uploading("c", "c.txt")]);
      update([uploading("a", "a.txt"), uploading("b", "b.txt")]);
      expect(text()).toEqual([]);
      update([{ ...uploading("a", "a.txt"), status: "ready" }, uploading("b", "b.txt")]);
      expect(text()).toEqual(["a.txt uploaded"]);
      update([
        { ...uploading("a", "a.txt"), status: "ready" },
        { ...uploading("b", "b.txt"), status: "failed", error: "Too many requests" },
      ]);
      expect(text()).toEqual(["b.txt failed: Too many requests"]);
      const nodes = [...region.childNodes];
      update([{ ...uploading("a", "a.txt"), status: "ready" }]);
      expect([...region.childNodes]).toEqual(nodes);
      update([uploading("c", "c.txt"), uploading("d", "d.txt")]);
      update([
        { ...uploading("c", "c.txt"), status: "failed" },
        { ...uploading("d", "d.txt"), status: "ready" },
      ]);
      expect(text()).toEqual(["c.txt failed", "d.txt uploaded"]);
    });

    test("shows an upload with no progress as indeterminate and says it is uploading", () => {
      const { root } = live({}, [
        { id: "a", name: "a.txt", size: 10, type: "text/plain", status: "uploading" },
      ]);
      expect(root.querySelector("progress")!.matches(":indeterminate")).toBe(true);
      expect(root.querySelector(".culmen-attachments__meta")!.textContent).toBe("Uploading");
    });

    test("shows a picture for an attachment with a preview, also while it uploads", () => {
      const { root, update } = live({}, [{ ...uploading("a", "a.png"), preview: picture }]);
      const image = root.querySelector("img");
      expect(image!.getAttribute("src")).toBe(picture);
      update([{ ...uploading("a", "a.png"), status: "ready", preview: picture }]);
      expect(root.querySelector("img")).toBe(image);
      update([{ ...uploading("a", "a.png"), status: "ready" }]);
      expect(root.querySelector("img")).toBeNull();
      expect(root.querySelector(".culmen-attachments__item > .culmen-icon")).not.toBeNull();
    });

    test("keeps the address of a picture while another file is added", async () => {
      const first = drawing("a");
      const { root, update } = live({}, [first]);
      const addresses = () => [...root.querySelectorAll("img")].map(({ src }) => src);
      await expect.poll(() => addresses()[0]).toMatch(/^blob:/);
      const before = addresses()[0];
      update([{ ...first }, drawing("b")]);
      await expect.poll(() => addresses().filter((src) => src.startsWith("blob:"))).toHaveLength(2);
      expect(addresses()[0]).toBe(before);
    });

    test("keeps focus on a remove button while its file's progress changes", async () => {
      const { root, update } = live();
      removeButtons(root)[1]!.focus();
      update(
        attachmentsFixture.map((attachment) =>
          attachment.id === "chart" ? { ...attachment, progress: 0.7 } : attachment,
        ),
      );
      expect(root.querySelector("progress")!.value).toBe(0.7);
      expect(document.activeElement).toBe(removeButtons(root)[1]);
    });
  });
}
