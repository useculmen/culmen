import type { ChangeDetails } from "@culmen/core";
import spec from "@culmen/core/specs/link-preview";
import { describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { renderMarkup } from "./markup.ts";
import { describeStatic, type StaticContract } from "./static.ts";

export interface LinkPreviewContract extends StaticContract<typeof spec> {
  href: string;
  title: string;
  description?: string;
  site?: string;
  image?: string;
  onRemove?: (details: ChangeDetails) => void;
}

export type Render = (props: LinkPreviewContract, container: HTMLElement) => () => void;

export const renderLinkPreviewMarkup: Render = ({ class: name }, container) =>
  renderMarkup(spec)(name === undefined ? {} : { class: name }, container);

const base: LinkPreviewContract = {
  href: "https://example.com/guide",
  title: "Retry uploads safely",
  description: "When to try again, how long to wait and when to stop.",
};

const picture = "/packages/icons/pictures/none.webp";

const site = (card: HTMLElement) => card.querySelector(".culmen-link-preview__site")?.textContent;

export function describeLinkPreview(render: Render, { scripted = true } = {}) {
  const mount = describeStatic<typeof spec, LinkPreviewContract>(
    spec,
    render,
    base,
    renderLinkPreviewMarkup,
  );

  describe.runIf(scripted)("LinkPreview behavior", () => {
    test("opens the link from anywhere on the card", () => {
      const card = mount();
      const box = card.getBoundingClientRect();
      for (const [x, y] of [
        [box.left + 4, box.top + 4],
        [box.right - 4, box.bottom - 4],
        [box.left + 20, box.top + box.height / 2],
      ] as const)
        expect(document.elementFromPoint(x, y)).toBe(card.querySelector("a"));
    });

    test("names the site when it is given and the host when it is not", () => {
      expect(site(mount({ href: "https://www.example.com:8080/a" }))).toBe("example.com:8080");
      expect(site(mount({ site: "Example guides" }))).toBe("Example guides");
      expect(site(mount({ href: "/guide" }))).toBeUndefined();
    });

    test("makes no link from an address that can run code", () => {
      const card = mount({ href: "javascript:alert(1)" });
      expect(card.querySelector("a")).toBeNull();
      expect(card.textContent).toContain(base.title);
    });

    test("leaves no gap for a picture that does not load", async () => {
      const card = mount({ image: picture });
      expect(card.querySelector("img")!.getAttribute("referrerpolicy")).toBe("no-referrer");
      await expect.poll(() => card.querySelector("img")).toBeNull();
    });

    test("removes the preview from its own button without opening the link", async () => {
      const onRemove = vi.fn();
      const followed = vi.fn((event: Event) => event.preventDefault());
      const card = mount({ onRemove });
      card.querySelector("a")!.addEventListener("click", followed);
      await userEvent.click(card.querySelector("button")!);
      expect(onRemove).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({ reason: "remove-press", source: "mouse" }),
      );
      expect(followed).not.toHaveBeenCalled();
      expect(card.querySelector("button")!.getAttribute("aria-label")).toBe(
        "Remove the preview of Retry uploads safely",
      );
    });
  });
}
