import spec from "@culmen/core/specs/file-preview";
import { describe, expect, test } from "vitest";
import { describeStatic, type StaticContract } from "./static.ts";

export interface FilePreviewContract extends StaticContract<typeof spec> {
  name?: string;
  src?: string | Blob;
}

export type Render = (props: FilePreviewContract, container: HTMLElement) => () => void;

export const picture =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='4' height='3'%3E%3Crect width='4' height='3' fill='%23888'/%3E%3C/svg%3E";

const pictureFile = () =>
  new File(['<svg xmlns="http://www.w3.org/2000/svg" width="4" height="3"/>'], "chart.svg", {
    type: "image/svg+xml",
  });

const imageOf = (root: HTMLElement) => root.querySelector("img");

export function describeFilePreview(render: Render, { scripted = true } = {}) {
  const mount = describeStatic<typeof spec, FilePreviewContract>(spec, render);

  describe("FilePreview", () => {
    test("shows a square with the file's icon, hidden from assistive technology", () => {
      const root = mount();
      const { width, height } = root.getBoundingClientRect();
      expect(width).toBe(height);
      expect(root.getAttribute("aria-hidden")).toBe("true");
      expect(root.querySelector(".culmen-file-icon")).not.toBeNull();
    });
  });

  describe.runIf(scripted)("FilePreview pictures", () => {
    test("shows the picture at an address in the same space as the icon", () => {
      const size = mount().getBoundingClientRect();
      const root = mount({ name: "chart.png", src: picture });
      expect(imageOf(root)!.getAttribute("src")).toBe(picture);
      expect(imageOf(root)!.getAttribute("alt")).toBe("");
      expect(root.querySelector(".culmen-file-icon")).toBeNull();
      const box = imageOf(root)!.getBoundingClientRect();
      expect([box.width, box.height]).toEqual([size.width, size.height]);
    });

    test("reads the picture in an image file and lets go of it when removed", async () => {
      const host = document.createElement("main");
      document.body.append(host);
      const dispose = render({ name: "chart.svg", src: pictureFile() }, host);
      await expect.poll(() => imageOf(host)?.naturalWidth).toBe(4);
      const address = imageOf(host)!.src;
      expect(address).toMatch(/^blob:/);
      dispose();
      await expect.poll(() => fetch(address).then(Boolean, () => false)).toBe(false);
    });

    test("shows the icon for a file that is not an image", () => {
      const root = mount({ name: "notes.txt", src: new File(["a"], "notes.txt") });
      expect(imageOf(root)).toBeNull();
      expect(root.querySelector(".culmen-file-icon")).not.toBeNull();
    });

    test("falls back to the icon when the picture does not load", async () => {
      const root = mount({ name: "chart.png", src: "data:image/png,broken" });
      await expect.poll(() => imageOf(root)).toBeNull();
      expect(root.querySelector(".culmen-file-icon")).not.toBeNull();
    });
  });
}
