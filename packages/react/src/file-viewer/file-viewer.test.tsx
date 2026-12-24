import "@culmen/css/file-viewer.css";
import { describeFileViewer } from "@culmen/conformance/file-viewer";
import { Activity, StrictMode } from "react";
import { afterEach, expect, test, vi } from "vitest";
import { mount, mountWith } from "../story-support/mount.tsx";
import { Table } from "../table/index.ts";
import { FileViewer } from "./file-viewer.tsx";

describeFileViewer(({ class: className, ...props }, container) =>
  mount(<FileViewer {...props} className={className} />, container),
);

vi.mock(import("../table/table.tsx"), { spy: true });

afterEach(() => vi.unstubAllGlobals());

const blob = new Blob(["# Kept"]);

const root = () => document.querySelector<HTMLElement>(".culmen-file-viewer")!;

test("never shows the file that was swapped out while it loaded", async () => {
  const answers = new Map<string, (text: string) => void>();
  vi.stubGlobal(
    "fetch",
    (url: string) =>
      new Promise<Response>((resolve) => answers.set(url, (text) => resolve(new Response(text)))),
  );
  const { dispose, set } = mountWith(
    "/first.md",
    (src) => (
      <StrictMode>
        <FileViewer name={src.slice(1)} src={src} />
      </StrictMode>
    ),
    document.body,
  );
  const seen: string[] = [];
  const watch = new MutationObserver(() => seen.push(root().textContent));
  watch.observe(root(), { subtree: true, childList: true, characterData: true });
  set("/second.md");
  answers.get("/first.md")!("# Old");
  await new Promise((resolve) => setTimeout(resolve, 100));
  expect(root().dataset["state"]).toBe("loading");
  answers.get("/second.md")!("# New");
  await expect.poll(() => root().querySelector("h1")?.textContent).toBe("New");
  set("/third.md");
  expect(root().querySelector("h1")).toBeNull();
  answers.get("/third.md")!("# Third");
  await expect.poll(() => root().querySelector("h1")?.textContent).toBe("Third");
  expect(seen.join()).not.toContain("Old");
  watch.disconnect();
  dispose();
});

test("shows the file again after it was hidden", async () => {
  const { dispose, set } = mountWith<"visible" | "hidden">(
    "visible",
    (mode) => (
      <Activity mode={mode}>
        <FileViewer name="notes.md" src={blob} />
      </Activity>
    ),
    document.body,
  );
  await expect.poll(() => root().querySelector("h1")?.textContent).toBe("Kept");
  set("hidden");
  set("visible");
  await expect.poll(() => root().querySelector("h1")?.textContent).toBe("Kept");
  dispose();
});

test("draws again only the row that changed", async () => {
  const { dispose, set } = mountWith(
    "a,b\n1,2\n3,4\n5,6",
    (text) => <FileViewer name="data.csv" text={text} />,
    document.body,
  );
  await expect.poll(() => root().dataset["state"]).toBe("ready");
  const rows = vi.mocked(Table.Row);
  rows.mockClear();
  set("a,b\n1,2\n3,4\n5,7");
  expect(root().querySelector("tbody")!.textContent).toBe("123457");
  expect(rows).toHaveBeenCalledTimes(2);
  dispose();
});
