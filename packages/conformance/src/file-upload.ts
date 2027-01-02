import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/file-upload";
import { propCases, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { uiSdkContract, type FieldContract, type Render } from "./field.ts";
import { renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test, vi } from "vitest";

export interface FileUploadRejectionContract {
  file: File;
  reasons: readonly string[];
}

export interface FileUploadContract extends FieldContract, SpecProps<typeof spec> {
  name?: string;
  accept?: string | readonly string[];
  multiple?: boolean;
  maxFiles?: number;
  maxFileSize?: number;
  defaultValue?: File[];
  onValueChange?: (files: File[]) => void;
  onReject?: (rejected: FileUploadRejectionContract[]) => void;
}

const label = "Supporting documents";
const description = "PDF or image, up to 5 MB each.";
const error = "Add at least one document.";

const file = (name: string, bytes: number, type = "") =>
  new File([new Uint8Array(bytes)], name, { type });

const lease = () => file("lease-2026.pdf", 184_320, "application/pdf");

const contract = uiSdkContract(
  new Set(["data-variant", "data-size"]),
  (node) => node.tag === "input" && node.attributes.type === "file",
);

const names = (root: HTMLElement) =>
  [...root.querySelectorAll(".culmen-file-upload__name")].map((name) => name.textContent);

const drop = (zone: HTMLElement, files: File[]) => {
  const dataTransfer = new DataTransfer();
  for (const dropped of files) dataTransfer.items.add(dropped);
  zone.dispatchEvent(new DragEvent("drop", { dataTransfer, bubbles: true, cancelable: true }));
};

export function describeFileUpload(render: Render<FileUploadContract>, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: Partial<FileUploadContract> = {}) => {
    const host = document.createElement("main");
    host.style.cssText = "inline-size: 20rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render({ label, defaultValue: [lease()], ...props }, host));
    const root = host.firstElementChild as HTMLElement;
    return {
      root,
      zone: root.querySelector<HTMLElement>(".culmen-file-upload__dropzone")!,
      trigger: root.querySelector<HTMLButtonElement>(".culmen-file-upload__trigger")!,
      list: root.querySelector<HTMLElement>(".culmen-file-upload__list")!,
      remove: root.querySelector<HTMLButtonElement>(".culmen-file-upload__remove")!,
    };
  };

  const cases = (base: Partial<FileUploadContract>) =>
    [{}, ...propCases(spec)].map(
      (props) => [JSON.stringify(props), { ...base, ...props }] as const,
    );

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("FileUpload in %s mode", (mode) => {
    test.each(cases({ description, error }))("%s passes axe", async (_, props) => {
      document.body.dataset.mode = mode;
      mount(props);
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("FileUpload spec conformance", () => {
    test.each([...cases({}), ...cases({ description, error })])(
      "renders the markup in the spec with %s",
      (_, props) => {
        const { root } = mount(props);
        const expected = document.createElement("div");
        disposers.push(renderMarkup(spec)({ label, ...props }, expected));
        expect(contract(structure(root))).toEqual(contract(structure(expected.firstElementChild!)));
      },
    );

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount().zone);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test("forwards class to the root", () => {
      expect(mount({ class: "app-field" }).root.classList.contains("app-field")).toBe(true);
    });
  });

  describe("FileUpload structure", () => {
    test("names the button with the label and its own text, and describes it with help text, then the error", () => {
      const { trigger } = mount({ description, error });
      const text = (attribute: string) =>
        trigger
          .getAttribute(attribute)!
          .split(" ")
          .map((id) => document.getElementById(id)!.textContent);
      expect(text("aria-labelledby")).toEqual([label, "Browse files"]);
      expect(text("aria-describedby")).toEqual([description, error]);
    });

    test("lists each file by name and size, with a remove button named for the file", () => {
      const { list, remove } = mount();
      expect(list.getAttribute("role")).toBe("list");
      expect(list.getAttribute("aria-label")).toBe("Files");
      expect(list.querySelector(".culmen-file-upload__size")!.textContent).toBe("184 kB");
      expect(remove.getAttribute("aria-label")).toBe("Remove lease-2026.pdf");
    });

    test("turns the button and the remove buttons off when disabled, and marks the button invalid", () => {
      const { trigger, remove } = mount({ disabled: true, invalid: true });
      expect(trigger.disabled).toBe(true);
      expect(remove.disabled).toBe(true);
      expect(trigger.getAttribute("aria-invalid")).toBe("true");
    });

    test("meets the 24 by 24 CSS pixel target size", () => {
      const { trigger, remove } = mount();
      for (const element of [trigger, remove]) {
        const { width, height } = element.getBoundingClientRect();
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
      }
    });

    test("draws the zone with a dashed boundary that turns to the danger color when invalid", () => {
      const plain = getComputedStyle(mount().zone);
      const invalid = getComputedStyle(mount({ invalid: true }).zone);
      expect(plain.borderTopStyle).toBe("dashed");
      expect(invalid.borderTopColor).not.toBe(plain.borderTopColor);
    });

    test("keeps a long file name on one line inside the item", () => {
      const { list } = mount({ defaultValue: [file(`${"quarterly-report-".repeat(8)}.pdf`, 10)] });
      const item = list.querySelector<HTMLElement>(".culmen-file-upload__item")!;
      expect(item.scrollWidth).toBeLessThanOrEqual(item.clientWidth);
    });
  });

  describe.runIf(scripted)("FileUpload behavior", () => {
    test("adds dropped files to the list and reports them", async () => {
      const onValueChange = vi.fn();
      const { root, zone } = mount({ multiple: true, onValueChange });
      drop(zone, [file("bill.png", 2048, "image/png")]);
      await vi.waitFor(() => expect(names(root)).toEqual(["lease-2026.pdf", "bill.png"]));
      expect(onValueChange.mock.lastCall![0].map((added: File) => added.name)).toEqual([
        "lease-2026.pdf",
        "bill.png",
      ]);
    });

    test("replaces the file when it holds only one", async () => {
      const { root, zone } = mount();
      drop(zone, [file("bill.png", 2048, "image/png")]);
      await vi.waitFor(() => expect(names(root)).toEqual(["bill.png"]));
    });

    test("leaves out a file of the wrong type or size and says why", async () => {
      const onReject = vi.fn();
      const { root, zone } = mount({ multiple: true, accept: ".pdf", maxFileSize: 1000, onReject });
      drop(zone, [file("bill.png", 10, "image/png"), file("scan.pdf", 2000, "application/pdf")]);
      await vi.waitFor(() => expect(onReject).toHaveBeenCalled());
      expect(
        onReject.mock.lastCall![0].map((rejected: FileUploadRejectionContract) => [
          rejected.file.name,
          rejected.reasons,
        ]),
      ).toEqual([
        ["bill.png", ["file-type"]],
        ["scan.pdf", ["file-too-large"]],
      ]);
      expect(names(root)).toEqual(["lease-2026.pdf"]);
    });

    test("removes a file with its button and reports the rest", async () => {
      const onValueChange = vi.fn();
      const { root, remove } = mount({ onValueChange });
      remove.click();
      await vi.waitFor(() => expect(names(root)).toEqual([]));
      expect(onValueChange).toHaveBeenLastCalledWith([], expect.anything());
    });

    test("submits its files under its name and asks for one when required", () => {
      const form = document.createElement("form");
      const { root } = mount({ name: "documents", required: true });
      form.append(root.closest("main")!);
      document.body.append(form);
      expect(new FormData(form).getAll("documents").map((sent) => (sent as File).name)).toEqual([
        "lease-2026.pdf",
      ]);
      expect(root.querySelector<HTMLInputElement>('input[type="file"]')!.required).toBe(true);
    });
  });
}
