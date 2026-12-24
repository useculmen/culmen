import spec from "@culmen/core/specs/qr-code";
import decodeQR from "qr/decode.js";
import { afterEach, describe, expect, test } from "vitest";
import { commands, page, server } from "vitest/browser";
import { describeStatic, type StaticContract } from "./static.ts";

export interface QrCodeContract extends StaticContract<typeof spec> {
  value?: string;
  logo?: string;
}

export type Render = (props: QrCodeContract, container: HTMLElement) => () => void;

export const qrCodeFixture = {
  value: "https://example.com/invite/7f3a",
  label: "QR code that opens your invitation",
};

const darkLogo =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1'%3E%3Crect width='1' height='1' fill='%23222'/%3E%3C/svg%3E";

const photograph = async (element: Element) => {
  const base64 = await page.screenshot({
    element: page.elementLocator(element),
    base64: true,
    save: false,
  });
  const picture = new Image();
  picture.src = `data:image/png;base64,${base64}`;
  await picture.decode();
  const canvas = document.createElement("canvas");
  canvas.width = picture.naturalWidth;
  canvas.height = picture.naturalHeight;
  const context = canvas.getContext("2d")!;
  context.drawImage(picture, 0, 0);
  return context.getImageData(0, 0, canvas.width, canvas.height);
};

const scan = async (element: Element) => decodeQR(await photograph(element), { timeLimit: 5000 });

const pixel = ({ data, width }: ImageData, x: number, y: number) => {
  const start = (Math.floor(y) * width + Math.floor(x)) * 4;
  return Array.from(data.subarray(start, start + 3));
};

const modules = (root: Element) => (root as SVGSVGElement).viewBox.baseVal.width;

export function describeQrCode(render: Render, { scripted = true } = {}) {
  const mount = describeStatic(spec, render);

  afterEach(() => commands.emulateForcedColors(false));

  describe("QrCode", () => {
    test("is an image named by its label", () => {
      const root = mount();
      expect(root.getAttribute("role")).toBe("img");
      expect(root.getAttribute("aria-label")).toBe(qrCodeFixture.label);
    });

    test.each(["light", "dark"])("scans in %s mode", async (mode) => {
      document.body.dataset.mode = mode;
      expect(await scan(mount().parentElement!)).toBe(qrCodeFixture.value);
    });

    test.each(["light", "dark"])("is black on a white margin in %s mode", async (mode) => {
      document.body.dataset.mode = mode;
      const root = mount();
      const picture = await photograph(root);
      const module = picture.width / modules(root);
      expect(pixel(picture, picture.width / 2, module * 2)).toEqual([255, 255, 255]);
      expect(pixel(picture, module * 2, picture.height / 2)).toEqual([255, 255, 255]);
      expect(pixel(picture, module * 4.5, module * 4.5)).toEqual([0, 0, 0]);
    });

    test.runIf(server.browser === "chromium")("scans in forced colors", async () => {
      await commands.emulateForcedColors(true);
      expect(await scan(mount().parentElement!)).toBe(qrCodeFixture.value);
    });

    test("stays square and takes the size it is given", () => {
      const root = mount();
      root.style.setProperty("--culmen-qr-code-size", "20rem");
      const { width, height } = root.getBoundingClientRect();
      expect([width, height]).toEqual([320, 320]);
    });

    test("never gets too small to scan", async () => {
      const root = mount();
      root.style.setProperty("--culmen-qr-code-size", "1rem");
      expect(root.getBoundingClientRect().width).toBe(modules(root) * 3);
      expect(await scan(root.parentElement!)).toBe(qrCodeFixture.value);
    });
  });

  describe.runIf(scripted)("QrCode with other content", () => {
    test.each(["light", "dark"])("scans with a dark logo in %s mode", async (mode) => {
      document.body.dataset.mode = mode;
      const root = mount({ logo: darkLogo });
      const picture = await photograph(root);
      expect(pixel(picture, picture.width / 2, picture.height / 2)).toEqual([34, 34, 34]);
      expect(await scan(root.parentElement!)).toBe(qrCodeFixture.value);
    });

    test("grows for a long value, which still scans", async () => {
      const value = `https://example.com/invite?token=${"7f3a".repeat(100)}`;
      const root = mount({ value });
      expect(root.getBoundingClientRect().width).toBeGreaterThan(192);
      expect(await scan(root.parentElement!)).toBe(value);
    });
  });
}
