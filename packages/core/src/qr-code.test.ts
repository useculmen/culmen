import encodeQR from "qr";
import decodeQR from "qr/decode.js";
import { describe, expect, test } from "vitest";
import { qrCode, type QrCode } from "./qr-code.ts";

const scale = 4;

const read = ({ size, path, logo }: QrCode, logoColor = 255) => {
  const width = size * scale;
  const data = new Uint8ClampedArray(width * width * 4).fill(255);
  const paint = (x: number, y: number, columns: number, rows: number, color: number) => {
    for (let row = y * scale; row < (y + rows) * scale; row++)
      for (let column = x * scale; column < (x + columns) * scale; column++)
        data.fill(color, (row * width + column) * 4, (row * width + column) * 4 + 3);
  };
  for (const [, x, y, run] of path.matchAll(/M(\d+) (\d+)h(\d+)/g))
    paint(Number(x), Number(y), Number(run), 1, 0);
  if (logo) paint(logo.offset, logo.offset, logo.size, logo.size, logoColor);
  return decodeQR({ width, height: width, data }, { timeLimit: 5000 });
};

const fullest = (version: number) => {
  let fits = 1;
  for (let step = 1024; step >= 1; step /= 2) {
    try {
      encodeQR("a".repeat(fits + step), "raw", { ecc: "high", version });
      fits += step;
    } catch {
      continue;
    }
  }
  return "a".repeat(fits);
};

test.each([
  "https://example.com/invite/7f3a",
  "otpauth://totp/Example:ada@example.com?secret=JBSWY3DPEHPK3PXP&issuer=Example",
  "Café ✓ 日本",
  "x".repeat(2953),
])("reads back as the value it was made from: %.40s", (value) => {
  expect(read(qrCode(value))).toBe(value);
});

test("keeps a clear margin of four modules on every side", () => {
  const { size, path } = qrCode("https://example.com");
  const runs = [...path.matchAll(/M(\d+) (\d+)h(\d+)/g)].map((run) => run.slice(1).map(Number));
  expect(Math.min(...runs.map(([x]) => x!))).toBe(4);
  expect(Math.min(...runs.map(([, y]) => y!))).toBe(4);
  expect(Math.max(...runs.map(([x, , run]) => x! + run!))).toBe(size - 4);
  expect(Math.max(...runs.map(([, y]) => y! + 1))).toBe(size - 4);
});

describe("with a logo", () => {
  test.each(Array.from({ length: 40 }, (_, index) => index + 1))(
    "a full code of version %i reads back under a light and a dark logo",
    (version) => {
      const value = fullest(version);
      const code = qrCode(value, { logo: true });
      expect(code.size).toBe(17 + version * 4 + 8);
      expect(code.logo).toBeDefined();
      expect(read(code, 255)).toBe(value);
      expect(read(code, 0)).toBe(value);
    },
  );

  test("leaves the logo out when the value needs its space", () => {
    const value = "x".repeat(1274);
    const code = qrCode(value, { logo: true });
    expect(code.logo).toBeUndefined();
    expect(read(code)).toBe(value);
  });
});

test("draws nothing to scan until there is a value", () => {
  const { path, logo } = qrCode("", { logo: true });
  expect([path, logo]).toEqual(["", undefined]);
});

test("refuses a value that no code can hold", () => {
  expect(() => qrCode("x".repeat(2954))).toThrow("Capacity overflow");
});
