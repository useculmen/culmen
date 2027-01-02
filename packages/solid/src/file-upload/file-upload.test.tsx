import "@culmen/css/field.css";
import "@culmen/css/file-upload.css";
import { describeFileUpload } from "@culmen/conformance/file-upload";
import { render } from "@solidjs/web";
import axe from "axe-core";
import { createSignal, flush } from "solid-js";
import { expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { LocaleProvider } from "../locale/index.ts";
import { FileUpload, type FileUploadStatus } from "./file-upload.tsx";

describeFileUpload((props, container) => {
  const dispose = render(() => <FileUpload {...props} />, container);
  flush();
  return dispose;
});

test("writes file sizes in the language of the provider", () => {
  onTestFinished(
    render(
      () => (
        <LocaleProvider locale="de-DE">
          <FileUpload
            label="Documents"
            savedFiles={[{ id: "a", name: "a.pdf", size: 1_500_000 }]}
          />
        </LocaleProvider>
      ),
      document.body,
    ),
  );
  flush();
  expect(document.querySelector(".culmen-file-upload__size")!.textContent).toBe("1,5 MB");
});

test("shows how each upload goes, retries one, and removes a saved file", async () => {
  const file = new File(["lease"], "lease.pdf");
  const [status, setStatus] = createSignal<FileUploadStatus>({ progress: 0.25 });
  const [saved, setSaved] = createSignal([
    { id: "a", name: "passport.pdf", size: 412_000, href: "#passport" },
    { id: "b", name: "photo.png" },
  ]);
  const onRetry = vi.fn(() => setStatus({ progress: 0 }));
  const main = document.body.appendChild(document.createElement("main"));
  const dispose = render(
    () => (
      <FileUpload
        label="Documents"
        defaultValue={[file]}
        status={() => status()}
        onRetry={onRetry}
        savedFiles={saved()}
        onRemoveSavedFile={(id) => setSaved((all) => all.filter((entry) => entry.id !== id))}
      />
    ),
    main,
  );
  onTestFinished(() => {
    dispose();
    main.remove();
  });
  flush();
  const bar = () => main.querySelector("progress");
  const violations = async () => (await axe.run(main)).violations.map(({ id }) => id);
  expect(bar()!.value).toBe(0.25);
  expect(bar()!.getAttribute("aria-label")).toBe("Uploading lease.pdf");
  expect(await violations()).toEqual([]);
  const before = bar();
  setStatus({ progress: 0.5 });
  flush();
  expect(bar()).toBe(before);
  expect(bar()!.value).toBe(0.5);
  setStatus({ progress: 0.5, error: "The connection was lost." });
  flush();
  expect(bar()).toBe(null);
  expect(main.querySelector(".culmen-file-upload__problem [role=status]")!.textContent).toBe(
    "The connection was lost.",
  );
  expect(await violations()).toEqual([]);
  await userEvent.click(page.getByRole("button", { name: "Retry lease.pdf" }));
  expect(onRetry).toHaveBeenCalledExactlyOnceWith(file);
  expect(document.activeElement!.ariaLabel).toBe("Remove lease.pdf");
  await userEvent.click(page.getByRole("button", { name: "Remove passport.pdf" }));
  expect(document.activeElement).toBe(
    page.getByRole("button", { name: "Remove photo.png" }).element(),
  );
  await userEvent.keyboard("{Enter}");
  expect(document.activeElement).toBe(main.querySelector(".culmen-file-upload__trigger"));
});

test("asks for a file only when none is saved, and names a file in a folder by its path", () => {
  const file = new File(["a"], "a.pdf");
  Object.defineProperty(file, "webkitRelativePath", { value: "2026/a.pdf" });
  const form = document.body.appendChild(document.createElement("form"));
  const show = (files: File[], savedFiles: { id: string; name: string }[]) =>
    render(
      () => (
        <FileUpload
          label="Files"
          name="files"
          required
          defaultValue={files}
          savedFiles={savedFiles}
        />
      ),
      form,
    );
  onTestFinished(() => form.remove());
  let dispose = show([], []);
  flush();
  expect(form.checkValidity()).toBe(false);
  dispose();
  dispose = show([file], [{ id: "a", name: "saved.pdf" }]);
  flush();
  expect(form.querySelector(".culmen-file-upload__remove")!.ariaLabel).toBe("Remove 2026/a.pdf");
  dispose();
  dispose = show([], [{ id: "a", name: "saved.pdf" }]);
  flush();
  expect(form.checkValidity()).toBe(true);
  dispose();
});
