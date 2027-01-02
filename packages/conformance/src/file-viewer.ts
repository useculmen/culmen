import type { PdfLoader, PdfMark } from "@culmen/core/engines/pdf";
import spec from "@culmen/core/specs/file-viewer";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { csvFixture, htmlFixture, pdfFixture } from "./file-fixtures.ts";
import { renderMarkup } from "./markup.ts";
import { agreement, loadPdfLibrary } from "./samples/pdf.ts";
import { describeStatic } from "./static.ts";

export interface FileViewerContract {
  fileName: string;
  class?: string;
  mediaType?: string;
  text?: string;
  src?: string | Blob;
  view?: string;
  streaming?: boolean;
  domains?: readonly string[];
  pdf?: { library: PdfLoader; marks?: readonly PdfMark[]; mark?: string };
}

export type Render = (props: FileViewerContract, container: HTMLElement) => () => void;

export const renderFileViewerMarkup: Render = ({ class: name }, container) =>
  renderMarkup(spec)(name === undefined ? {} : { class: name }, container);

const frameOf = (root: HTMLElement) => root.querySelector("iframe")!;

const policyOf = async (root: HTMLElement) => {
  const page = await (await fetch(frameOf(root).src)).text();
  return /Content-Security-Policy" content="([^"]*)"/.exec(page)![1]!;
};

const heard = (type: string) =>
  new Promise<unknown>((resolve) => {
    const listen = ({ data }: MessageEvent<{ type?: string; value?: unknown }>) => {
      if (data?.type !== type) return;
      removeEventListener("message", listen);
      resolve(data.value);
    };
    addEventListener("message", listen);
  });

const report = (type: string, script: string) =>
  `<script>(async () => { const value = await (async () => { ${script} })(); parent.parent.postMessage({ type: "${type}", value }, "*"); })()</script>`;

export function describeFileViewer(render: Render, { scripted = true } = {}) {
  const mount = describeStatic<typeof spec, FileViewerContract>(
    spec,
    render,
    { fileName: "report.docx", src: "https://example.com/report.docx" },
    renderFileViewerMarkup,
  );

  const open = async (props: FileViewerContract, state = "ready") => {
    const root = mount({ src: undefined as never, ...props });
    await expect.poll(() => root.dataset.state).toBe(state);
    return root;
  };

  describe.runIf(scripted)("FileViewer behavior", () => {
    afterEach(() => {
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
    });

    test("draws each kind of text", async () => {
      const notes = await open({ fileName: "notes.md", text: "# Notes" });
      expect(notes.querySelector("h1")!.textContent).toBe("Notes");
      const code = await open({ fileName: "retry.ts", text: "const a = 1;" });
      expect(code.querySelector("code")!.textContent).toContain("const a = 1;");
      const table = await open({ fileName: "uploads.csv", text: csvFixture });
      expect([...table.querySelectorAll("tr")].map(({ cells }) => cells.length)).toEqual([
        4, 4, 4, 4,
      ]);
      expect(table.querySelector("td:nth-child(4)")!.textContent).toBe(
        "Before the fix, with retries",
      );
    });

    test("shows Markdown, HTML and tables as code in the source view", async () => {
      for (const name of ["notes.md", "page.html", "uploads.csv"]) {
        const root = await open({ fileName: name, text: "# One", view: "source" });
        expect(root.querySelector("code")!.textContent).toContain("# One");
        expect(root.querySelector("iframe, h1, table")).toBeNull();
      }
    });

    test("shows a page as code until it is written", async () => {
      const root = await open({ fileName: "page.html", text: htmlFixture, streaming: true });
      expect(root.querySelector("iframe")).toBeNull();
      expect(root.querySelector("code")).not.toBeNull();
    });

    test("runs a page without access to the app or the network", async () => {
      const news = heard("report");
      const root = await open({
        fileName: "page.html",
        text: report(
          "report",
          `const tryTo = async (run) => { try { return await run() ?? "done"; } catch { return "blocked"; } };
          return Promise.all([
            tryTo(() => top.document.title),
            tryTo(() => { document.querySelector("base").remove(); return document.baseURI === "about:srcdoc" ? "blocked" : document.baseURI; }),
            tryTo(() => document.referrer || "blocked"),
            tryTo(() => localStorage.length),
            tryTo(() => document.cookie || "blocked"),
            tryTo(() => fetch("${location.href}", { mode: "no-cors" }).then(() => "loaded")),
            tryTo(() => { top.location = "about:blank"; }),
            tryTo(() => window.open("about:blank") ? "opened" : "blocked"),
          ]);`,
        ),
      });
      expect(await news).toEqual(Array.from({ length: 8 }, () => "blocked"));
      expect([...frameOf(root).sandbox]).toEqual(["allow-scripts"]);
    });

    test("keeps a page from moving its frame to another address", async () => {
      const moved = vi.fn();
      void heard("moved").then(moved);
      const news = heard("moving");
      const target = `data:text/html,${encodeURIComponent(report("moved", "return 1;"))}`;
      await open({
        fileName: "page.html",
        text: report(
          "moving",
          `setTimeout(() => { location = ${JSON.stringify(target).replaceAll("<", "\\u003c")}; });`,
        ),
      });
      await news;
      await new Promise((resolve) => setTimeout(resolve, 300));
      expect(moved).not.toHaveBeenCalled();
    });

    test("follows a link to a heading inside the page", async () => {
      const news = heard("scrolled");
      await open({
        fileName: "page.html",
        text: `<!doctype html><a href="#end">End</a><div style="height: 3000px"></div><h2 id="end">End</h2>${report(
          "scrolled",
          `if (document.readyState !== "complete") await new Promise((done) => { addEventListener("load", done); }); document.querySelector("a").click(); for (let turn = 0; turn < 100 && scrollY === 0; turn++) await new Promise((done) => { setTimeout(done, 20); }); return scrollY > 0;`,
        )}`,
      });
      expect(await news).toBe(true);
    });

    test("lets a page load only from the addresses the app names", async () => {
      const page = { fileName: "page.html", text: "One" };
      expect(await policyOf(await open(page))).toContain("connect-src 'none';");
      const named = await policyOf(await open({ ...page, domains: ["https://cdn.example.com"] }));
      expect(named).toContain("connect-src https://cdn.example.com;");
      expect(named).toContain("img-src data: blob: https://cdn.example.com;");
    });

    test("fetches text from an address, and offers the file when that fails", async () => {
      const fetched = vi.fn(async (url: string) =>
        url.endsWith("lost.md") ? new Response("", { status: 404 }) : new Response("# Fetched"),
      );
      vi.stubGlobal("fetch", fetched);
      const notes = await open({ fileName: "notes.md", src: "/notes.md" });
      expect(notes.querySelector("h1")!.textContent).toBe("Fetched");
      const lost = await open({ fileName: "lost.md", src: "/lost.md" }, "failed");
      expect(lost.querySelector("[role=status]")!.textContent).toBe("lost.md did not load.");
      expect(lost.querySelector("a")!.getAttribute("href")).toBe("/lost.md");
    });

    test("never links to an address that runs a script", async () => {
      const root = await open({ fileName: "a.docx", src: "javascript:alert(1)" }, "unsupported");
      expect(root.querySelector("a")).toBeNull();
    });

    test("shows a PDF in PdfViewer when it gets the library, also where the browser has none", async () => {
      vi.spyOn(navigator, "pdfViewerEnabled", "get").mockReturnValue(false);
      const root = await open({
        fileName: "agreement.pdf",
        src: agreement(),
        pdf: {
          library: loadPdfLibrary,
          marks: [{ id: "notice", quote: "period of 90 days" }],
          mark: "notice",
        },
      });
      await expect.poll(() => root.querySelector("[data-current]")).not.toBeNull();
      expect(root.querySelector("iframe")).toBeNull();
      const viewer = root.querySelector<HTMLElement>(".culmen-pdf-viewer")!;
      expect(viewer.offsetHeight).toBe(root.offsetHeight);
    });

    test("shows a PDF in the browser's viewer, and offers it where there is none", async () => {
      const pdf = vi.spyOn(navigator, "pdfViewerEnabled", "get").mockReturnValue(true);
      const shown = await open({ fileName: "report.pdf", src: pdfFixture() });
      expect(frameOf(shown).src).toMatch(/^blob:/);
      expect(frameOf(shown).title).toBe("report.pdf");
      const page = new Blob([htmlFixture], { type: "application/pdf" });
      const fake = await open({ fileName: "fake.pdf", src: page }, "failed");
      expect(fake.querySelector("iframe")).toBeNull();
      pdf.mockReturnValue(false);
      const offered = await open({ fileName: "report.pdf", src: pdfFixture() }, "unsupported");
      expect(offered.querySelector("a")!.download).toBe("report.pdf");
    });

    test("gives a downloaded page an address that cannot run on this site", async () => {
      const large = new Blob([htmlFixture, " ".repeat(1_000_001)], { type: "text/html" });
      const root = await open({ fileName: "page.html", src: large }, "large");
      const blob = await (await fetch(root.querySelector("a")!.href)).blob();
      expect(blob.type).toBe("application/octet-stream");
    });

    test("reaches a page with the keyboard and leaves it again", async () => {
      const ready = heard("ready");
      const news = heard("focused");
      const root = await open({
        fileName: "page.html",
        text: `<button onfocus="parent.parent.postMessage({ type: 'focused' }, '*')">One</button><script>parent.parent.postMessage({ type: "ready" }, "*")</script>`,
      });
      await ready;
      const after = document.createElement("button");
      root.after(after);
      await userEvent.tab();
      await expect
        .poll(async () => {
          if (document.activeElement !== after) await userEvent.tab();
          return document.activeElement === after;
        })
        .toBe(true);
      await news;
    });
  });
}
