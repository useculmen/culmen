import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createServer } from "vite";
import areas from "../drawings/index.ts";
import type { Drawing } from "./draw.ts";
import { stamp } from "./stamp.ts";

const SIZE = 256;
const TABS = 4;

const pictures = new URL("../pictures/", import.meta.url);
const record = new URL("stamps.json", pictures);
mkdirSync(pictures, { recursive: true });

const before: Record<string, string> = existsSync(record)
  ? JSON.parse(readFileSync(record, "utf8"))
  : {};
const icons: [string, Drawing][] = Object.values(areas).flatMap((area) => Object.entries(area));
const stamps = Object.fromEntries(icons.map(([name, drawing]) => [name, stamp(drawing)]));
const changed = icons.filter(([name]) => before[name] !== stamps[name]);

const server = await createServer({
  root: fileURLToPath(new URL("..", import.meta.url)),
  configFile: false,
  logLevel: "error",
  optimizeDeps: { entries: ["scripts/shoot.ts"] },
});
await server.listen();
const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

const draw = async () => {
  const page = await browser.newPage();
  await page.route("**/studio.html", (route) =>
    route.fulfill({ contentType: "text/html", body: "<!doctype html>" }),
  );
  await page.goto(`${server.resolvedUrls!.local[0]}studio.html`);
  const studio = await page.evaluateHandle(
    async ([module, size]) => {
      const { createStudio }: typeof import("./shoot.ts") = await import(module);
      return createStudio(size);
    },
    ["/scripts/shoot.ts", SIZE] as const,
  );
  for (let icon = changed.pop(); icon; icon = changed.pop()) {
    const [name, drawing] = icon;
    const picture = await studio.evaluate((render, shape) => render(shape), drawing);
    writeFileSync(
      new URL(`${name}.webp`, pictures),
      Buffer.from(picture.slice(picture.indexOf(",") + 1), "base64"),
    );
  }
};

await Promise.all(Array.from({ length: TABS }, draw));
await browser.close();
await server.close();
writeFileSync(record, `${JSON.stringify(stamps, null, 2)}\n`);
