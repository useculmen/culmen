import type { ChangeDetails } from "@culmen/core";
import type { PdfDocument, PdfLibrary, PdfLoader, PdfMark } from "@culmen/core/engines/pdf";
import spec from "@culmen/core/specs/pdf-viewer";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { renderMarkup } from "./markup.ts";
import { agreement, agreementSheets, loadPdfLibrary, pdfFile } from "./samples/pdf.ts";
import { describeStatic } from "./static.ts";

const pressFind = (target: Element) => {
  const event = new KeyboardEvent("keydown", {
    key: "f",
    ctrlKey: !/Mac/.test(navigator.platform),
    metaKey: /Mac/.test(navigator.platform),
    bubbles: true,
    cancelable: true,
  });
  target.dispatchEvent(event);
  return event.defaultPrevented;
};

export interface PdfViewerContract {
  fileName: string;
  src: string | Blob;
  library: PdfLoader;
  class?: string;
  page?: number;
  defaultPage?: number;
  onPageChange?: (page: number, details: ChangeDetails) => void;
  marks?: readonly PdfMark[];
  mark?: string | null;
  defaultMark?: string | null;
  onMarkChange?: (mark: string | null, details: ChangeDetails) => void;
}

export type Render = (props: PdfViewerContract, container: HTMLElement) => () => void;

export type RenderLive = (
  props: PdfViewerContract,
  container: HTMLElement,
) => { update: (props: Partial<PdfViewerContract>) => void; dispose: () => void };

export const renderPdfViewerMarkup: Render = ({ class: name }, container) =>
  renderMarkup(spec)(name === undefined ? {} : { class: name }, container);

const pending: PdfLoader = () => new Promise(() => {});

const longFile = () =>
  pdfFile(Array.from({ length: 40 }, (_, index) => ({ lines: [`# Sheet ${index + 1}`, "same"] })));

const refusing =
  (name: string): PdfLoader =>
  async () => ({
    ...((await loadPdfLibrary()) as PdfLibrary),
    getDocument: () => ({
      promise: Promise.reject(Object.assign(new Error(name), { name })),
      destroy: () => Promise.resolve(),
    }),
  });

const changing =
  (change: (file: PdfDocument) => void): PdfLoader =>
  async () => {
    const library = (await loadPdfLibrary()) as PdfLibrary;
    return {
      ...library,
      getDocument: (request: never) => {
        const task = library.getDocument(request);
        const promise = task.promise.then((file) => {
          change(file);
          return file;
        });
        return { promise, destroy: () => task.destroy() };
      },
    };
  };

const crowded = changing((file) => Object.defineProperty(file, "numPages", { value: 1_000_000 }));

const undrawable = changing((file) => {
  const getPage = file.getPage.bind(file);
  file.getPage = async (number) => {
    const sheet = await getPage(number);
    if (number === 1)
      sheet.render = () => ({ promise: Promise.reject(new Error("broken")), cancel() {} });
    return sheet;
  };
});

const marks: readonly PdfMark[] = [
  {
    id: "credit",
    quote: "a credit of 10 percent of the monthly fee for each full hour of interruption",
  },
  { id: "notice", page: 2, quote: "a notice period of 90 days" },
  { id: "gone", page: 3, quote: "The supplier insures the data" },
];

export function describePdfViewer(render: Render, renderLive?: RenderLive) {
  const mount = describeStatic<typeof spec, PdfViewerContract>(
    spec,
    render,
    { fileName: "agreement.pdf", src: "/agreement.pdf", library: pending },
    renderPdfViewerMarkup,
  );

  describe.runIf(renderLive)("PdfViewer behavior", () => {
    let live: ReturnType<RenderLive> | undefined;
    let host: HTMLElement;

    beforeEach(async () => {
      await page.viewport(700, 640);
      host = document.createElement("main");
      document.body.append(host);
    });

    afterEach(() => {
      live?.dispose();
      live = undefined;
    });

    const open = async (props: Partial<PdfViewerContract> = {}, state = "ready") => {
      live = renderLive!(
        { fileName: "agreement.pdf", src: agreement(), library: loadPdfLibrary, ...props },
        host,
      );
      const root = host.querySelector<HTMLElement>(".culmen-pdf-viewer")!;
      await expect.poll(() => root.dataset.state).toBe(state);
      return root;
    };

    const viewport = () => host.querySelector<HTMLElement>(".culmen-pdf-viewer__viewport")!;
    const field = () => host.querySelector<HTMLInputElement>(".culmen-pdf-viewer__field")!;
    const pageAt = (number: number) =>
      host.querySelectorAll<HTMLElement>(".culmen-pdf-viewer__page")[number - 1]!;
    const current = () =>
      host.querySelectorAll<HTMLElement>(".culmen-pdf-viewer__mark[data-current]");
    const button = (name: string) => host.querySelector<HTMLElement>(`[aria-label="${name}"]`)!;
    const result = () => host.querySelector(".culmen-pdf-viewer__result")!.textContent;
    const missing = () => host.querySelector(".culmen-pdf-viewer__missing");
    const drawn = (number: number) =>
      expect
        .poll(() => pageAt(number).querySelector(".culmen-pdf-viewer__text span"))
        .not.toBeNull();

    const isInView = (element: Element) => {
      const box = element.getBoundingClientRect();
      const view = viewport().getBoundingClientRect();
      return box.top >= view.top && box.bottom <= view.bottom;
    };

    const scroll = async (top: number) => {
      viewport().scrollTop = top;
      await new Promise((resolve) => setTimeout(resolve, 100));
    };

    const goTo = async (number: string) => {
      await userEvent.click(field());
      await userEvent.fill(field(), number);
      await userEvent.keyboard("{Enter}");
    };

    test("draws the pages near the view and lets go of the others", async () => {
      await open({ src: longFile() });
      expect(host.querySelectorAll(".culmen-pdf-viewer__page")).toHaveLength(40);
      expect(host.querySelector(".culmen-pdf-viewer__count")!.textContent).toBe("of 40");
      await drawn(1);
      expect(pageAt(1).getAttribute("aria-label")).toBe("Page 1");
      expect(pageAt(1).textContent).toContain("Sheet 1");
      await expect.poll(() => pageAt(1).querySelectorAll("br").length).toBeGreaterThan(0);
      await expect.poll(() => pageAt(1).querySelectorAll("br[role]").length).toBe(0);
      await goTo("30");
      await drawn(30);
      expect(pageAt(1).childElementCount).toBe(0);
      expect(host.querySelectorAll("canvas").length).toBeLessThan(8);
    });

    test("goes to the page a person types and follows their scrolling", async () => {
      const onPageChange = vi.fn();
      await open({ onPageChange });
      await goTo("3");
      expect(onPageChange).toHaveBeenLastCalledWith(
        3,
        expect.objectContaining({ reason: "input-change" }),
      );
      expect(field().value).toBe("3");
      expect(isInView(pageAt(3).querySelector("canvas") ?? pageAt(3))).toBe(false);
      expect(pageAt(3).getBoundingClientRect().top).toBeGreaterThanOrEqual(
        viewport().getBoundingClientRect().top,
      );
      await scroll(0);
      await expect.poll(() => field().value).toBe("1");
      expect(onPageChange).toHaveBeenLastCalledWith(
        1,
        expect.objectContaining({ reason: "scroll" }),
      );
      await goTo("99");
      expect(field().value).toBe("4");
      await goTo("none");
      expect(field().value).toBe("4");
    });

    test("stays on its page when the app refuses the one typed", async () => {
      await open({
        defaultPage: 2,
        onPageChange: (_, details) => {
          if (details.reason === "input-change") details.cancel();
        },
      });
      await expect.poll(() => field().value).toBe("2");
      const { scrollTop } = viewport();
      await goTo("4");
      expect(field().value).toBe("2");
      expect(viewport().scrollTop).toBe(scrollTop);
    });

    test("opens at a passage whose words break over lines", async () => {
      await open({ marks, defaultMark: "credit" });
      await expect.poll(() => current().length).toBe(3);
      expect(field().value).toBe("2");
      await expect.poll(() => [...current()].every(isInView)).toBe(true);
      const line = [...pageAt(2).querySelectorAll(".culmen-pdf-viewer__text span")].find((span) =>
        span.textContent.startsWith("of 10 percent"),
      )!;
      const [box, text] = [current()[1]!, line].map((element) => element.getBoundingClientRect());
      expect(Math.abs(box!.left - text!.left)).toBeLessThan(2);
      expect(Math.abs(box!.width - text!.width)).toBeLessThan(2);
    });

    test("finds a passage on another page than the one it was said to be on", async () => {
      await open({ marks, mark: null });
      live!.update({ mark: "notice" });
      await expect.poll(() => current().length).toBeGreaterThan(0);
      expect(field().value).toBe("4");
      expect(pageAt(4).contains(current()[0]!)).toBe(true);
    });

    test("opens the same passage again after the person scrolled away", async () => {
      const onMarkChange = vi.fn((mark: string | null) => live!.update({ mark }));
      await open({ marks, mark: "notice", onMarkChange });
      await expect.poll(() => [...current()].some(isInView)).toBe(true);
      expect(onMarkChange).not.toHaveBeenCalled();
      await scroll(0);
      expect(onMarkChange).toHaveBeenCalledExactlyOnceWith(
        null,
        expect.objectContaining({ reason: "scroll" }),
      );
      live!.update({ mark: "notice" });
      await expect.poll(() => [...current()].some(isInView)).toBe(true);
    });

    test("opens the same passage again after a typed page, a link or a search", async () => {
      const onMarkChange = vi.fn((mark: string | null) => live!.update({ mark }));
      await open({ marks, mark: null, onMarkChange });
      const leaves = async (move: () => Promise<unknown>) => {
        onMarkChange.mockClear();
        live!.update({ mark: "notice" });
        await expect.poll(() => [...current()].some(isInView)).toBe(true);
        await move();
        await expect.poll(() => onMarkChange.mock.calls.length).toBe(1);
        expect([...current()].some(isInView)).toBe(false);
      };
      await leaves(() => goTo("1"));
      await userEvent.click(button("Find in the file"));
      await leaves(() => userEvent.keyboard("CUSTOMER pays within"));
      await userEvent.keyboard("{Escape}");
      await goTo("1");
      await expect.poll(() => pageAt(1).querySelector("button")).not.toBeNull();
      const link = pageAt(1).querySelector("button")!;
      await leaves(async () => link.click());
    });

    test("keeps focus in the viewer when the page with the focused link goes", async () => {
      await open({
        src: pdfFile([
          { lines: ["Next"], links: [{ line: 0, to: 2 }] },
          ...Array.from({ length: 20 }, () => ({ lines: ["same"] })),
        ]),
      });
      await expect.poll(() => pageAt(1).querySelector("button")).not.toBeNull();
      pageAt(1).querySelector("button")!.focus({ preventScroll: true });
      await scroll(viewport().scrollHeight);
      await expect.poll(() => pageAt(1).childElementCount).toBe(0);
      expect(document.activeElement).toBe(viewport());
    });

    test("does not submit the form around it from the page field", async () => {
      const form = document.createElement("form");
      const onSubmit = vi.fn((event: Event) => event.preventDefault());
      form.addEventListener("submit", onSubmit);
      host.append(form);
      host = form;
      await open();
      await goTo("2");
      expect(field().value).toBe("2");
      expect(onSubmit).not.toHaveBeenCalled();
    });

    test("says when a passage is not in the file, and shows the page it was said to be on", async () => {
      await open({ marks, defaultMark: "gone" });
      await expect.poll(missing).not.toBeNull();
      expect(field().value).toBe("3");
      await scroll(0);
      await expect.poll(missing).toBeNull();
    });

    test("searches the whole file and steps through the results", async () => {
      await open();
      await userEvent.click(button("Find in the file"));
      await userEvent.keyboard("CUSTOMER pays within");
      await expect.poll(result).toBe("1 of 1");
      expect(field().value).toBe("3");
      await userEvent.fill(host.querySelector("[role=search] input")!, "percent");
      await expect.poll(result).toBe("1 of 4");
      const match = () => host.querySelector(".culmen-pdf-viewer__match[data-current]");
      await expect.poll(() => match() !== null && isInView(match()!)).toBe(true);
      await userEvent.keyboard("{Enter}{Enter}");
      await expect.poll(result).toBe("3 of 4");
      await expect.poll(() => field().value).toBe("3");
      await userEvent.keyboard("{Shift>}{Enter}{/Shift}");
      await expect.poll(result).toBe("2 of 4");
      await userEvent.fill(host.querySelector("[role=search] input")!, "interruption");
      await expect.poll(result).toBe("1 of 1");
      await userEvent.fill(host.querySelector("[role=search] input")!, "insurance");
      await expect.poll(result).toBe("No results");
      await userEvent.keyboard("{Escape}");
      expect(host.querySelector("[role=search]")).toBeNull();
      expect(document.activeElement).toBe(button("Find in the file"));
      await expect.poll(match).toBeNull();
    });

    test("opens the search with the find keys, and leaves a second press to the browser", async () => {
      await open();
      expect(pressFind(viewport())).toBe(true);
      const query = host.querySelector("[role=search] input")!;
      expect(document.activeElement).toBe(query);
      expect(pressFind(query)).toBe(false);
    });

    test("says that a file without text cannot be searched", async () => {
      await open({ src: pdfFile([{ lines: [] }]) });
      await userEvent.click(button("Find in the file"));
      await userEvent.keyboard("fee");
      await expect.poll(result).toBe("This file has no text to search.");
    });

    test("follows the links in the file", async () => {
      await open();
      await drawn(1);
      await expect.poll(() => pageAt(1).querySelectorAll("button")).toHaveLength(3);
      const outside = pageAt(1).querySelector("a")!;
      expect(outside.href).toBe("https://example.com/prices");
      expect(outside.rel).toBe("noopener noreferrer");
      const inside = pageAt(1).querySelectorAll("button")[1]!;
      expect(inside.getAttribute("aria-label")).toBe("2. Fees and payment");
      await userEvent.click(inside);
      await expect.poll(() => field().value).toBe("3");
      expect(document.activeElement).toBe(viewport());
    });

    test("zooms around the place that is read, and back to the width of the viewer", async () => {
      await open({ defaultPage: 3 });
      await expect.poll(() => field().value).toBe("3");
      const { width } = pageAt(3).getBoundingClientRect();
      expect(width).toBeLessThanOrEqual(viewport().clientWidth);
      await userEvent.click(button("Zoom in"));
      await userEvent.click(button("Zoom in"));
      expect(pageAt(3).getBoundingClientRect().width).toBeGreaterThan(width);
      expect(field().value).toBe("3");
      const canvas = () => pageAt(3).querySelector("canvas");
      const isSharp = () =>
        Math.abs(
          (canvas()?.width ?? 0) - pageAt(3).getBoundingClientRect().width * devicePixelRatio,
        ) < 2;
      await expect.poll(isSharp).toBe(true);
      await userEvent.click(host.querySelector(".culmen-pdf-viewer__zoom")!);
      expect(pageAt(3).getBoundingClientRect().width).toBeCloseTo(width, 0);
    });

    test("fits a page that is wider than the first", async () => {
      await open({
        src: pdfFile([agreementSheets[0]!, { lines: ["# Wide"], size: [1600, 500] }]),
      });
      await drawn(2);
      expect(viewport().scrollWidth).toBe(viewport().clientWidth);
      const { width, height } = pageAt(2).getBoundingClientRect();
      expect(width / height).toBeCloseTo(3.2, 1);
    });

    test("opens another file at its start", async () => {
      await open({ defaultMark: "notice", marks });
      await expect.poll(() => field().value).toBe("4");
      live!.update({ src: longFile(), marks: [] });
      await expect.poll(() => pageAt(40)).toBeDefined();
      await drawn(1);
      expect(field().value).toBe("1");
      expect(host.querySelectorAll(".culmen-pdf-viewer__page")).toHaveLength(40);
    });

    test("keeps working when another viewer on the page closes", async () => {
      const other = document.createElement("div");
      document.body.append(other);
      const second = renderLive!(
        { fileName: "other.pdf", src: longFile(), library: loadPdfLibrary },
        other,
      );
      await open({ src: longFile() });
      await expect.poll(() => other.querySelector("canvas")).not.toBeNull();
      second.dispose();
      await goTo("20");
      await drawn(20);
    });

    test("says which page cannot be drawn, and draws the others", async () => {
      await open({ library: undrawable });
      await expect.poll(() => pageAt(1).textContent).toBe("This page cannot be shown.");
      await goTo("3");
      await drawn(3);
    });

    test("does not open a file that claims a million pages", async () => {
      const root = await open({ library: crowded }, "failed");
      expect(root.querySelectorAll(".culmen-pdf-viewer__page")).toHaveLength(0);
      expect(root.querySelector(".culmen-link")).not.toBeNull();
    });

    test("offers the download of a file that is broken or locked", async () => {
      const broken = await open({ src: new Blob(["not a PDF"], { type: "text/html" }) }, "failed");
      expect(broken.querySelector("[role=status]")!.textContent).toBe(
        "agreement.pdf did not load.",
      );
      expect(broken.querySelector<HTMLAnchorElement>(".culmen-link")!.download).toBe(
        "agreement.pdf",
      );
      const { href } = broken.querySelector<HTMLAnchorElement>(".culmen-link")!;
      expect((await (await fetch(href)).blob()).type).toBe("application/pdf");
      live!.dispose();
      const locked = await open({ library: refusing("PasswordException") }, "locked");
      expect(locked.querySelector("[role=status]")!.textContent).toBe(
        "agreement.pdf needs a password.",
      );
    });
  });

  describe("PdfViewer layout", () => {
    test("fills the panel of an artifact", () => {
      const panel = document.createElement("div");
      panel.className = "culmen-artifact-panel__content";
      panel.style.blockSize = "500px";
      document.body.append(panel);
      expect(mount({}, panel).offsetHeight).toBe(500);
    });
  });
}
