import "@culmen/css/field.css";
import "@culmen/css/file-upload.css";
import { describeFileUpload } from "@culmen/conformance/file-upload";
import { useState } from "react";
import { flushSync } from "react-dom";
import { expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { mount } from "../story-support/mount.tsx";
import { LocaleProvider } from "../locale/index.ts";
import { FileUpload } from "./file-upload.tsx";
import type { FileUploadStatus } from "./types.ts";

describeFileUpload(({ class: className, ...props }, container) =>
  mount(<FileUpload {...props} className={className} />, container),
);

test("writes file sizes in the language of the provider", () => {
  onTestFinished(
    mount(
      <LocaleProvider locale="de-DE">
        <FileUpload label="Documents" savedFiles={[{ id: "a", name: "a.pdf", size: 1_500_000 }]} />
      </LocaleProvider>,
      document.body.appendChild(document.createElement("div")),
    ),
  );
  expect(document.querySelector(".culmen-file-upload__size")!.textContent).toBe("1,5 MB");
});

test("shows how each upload goes, retries one, and removes a saved file", async () => {
  const file = new File(["lease"], "lease.pdf");
  let setStatus!: (next: FileUploadStatus) => void;
  const onRetry = vi.fn(() => setStatus({ progress: 0 }));
  const Documents = () => {
    const [status, change] = useState<FileUploadStatus>({ progress: 0.25 });
    const [saved, setSaved] = useState([
      { id: "a", name: "passport.pdf", size: 412_000, href: "#passport" },
      { id: "b", name: "photo.png" },
    ]);
    setStatus = change;
    return (
      <FileUpload
        label="Documents"
        defaultValue={[file]}
        status={() => status}
        onRetry={onRetry}
        savedFiles={saved}
        onRemoveSavedFile={(id) => setSaved((all) => all.filter((entry) => entry.id !== id))}
      />
    );
  };
  const main = document.body.appendChild(document.createElement("main"));
  const dispose = mount(<Documents />, main);
  onTestFinished(() => {
    dispose();
    main.remove();
  });
  const bar = () => main.querySelector("progress");
  const before = bar();
  expect(before!.value).toBe(0.25);
  expect(before!.getAttribute("aria-label")).toBe("Uploading lease.pdf");
  flushSync(() => setStatus({ progress: 0.5 }));
  expect(bar()).toBe(before);
  expect(bar()!.value).toBe(0.5);
  flushSync(() => setStatus({ progress: 0.5, error: "The connection was lost." }));
  expect(bar()).toBe(null);
  expect(main.querySelector(".culmen-file-upload__problem [role=status]")!.textContent).toBe(
    "The connection was lost.",
  );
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
    mount(
      <FileUpload
        label="Files"
        name="files"
        required
        defaultValue={files}
        savedFiles={savedFiles}
      />,
      form,
    );
  onTestFinished(() => form.remove());
  let dispose = show([], []);

  expect(form.checkValidity()).toBe(false);
  dispose();
  dispose = show([file], [{ id: "a", name: "saved.pdf" }]);

  expect(form.querySelector(".culmen-file-upload__remove")!.ariaLabel).toBe("Remove 2026/a.pdf");
  dispose();
  dispose = show([], [{ id: "a", name: "saved.pdf" }]);

  expect(form.checkValidity()).toBe(true);
  dispose();
});
