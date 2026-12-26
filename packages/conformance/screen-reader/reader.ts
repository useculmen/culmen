import { appendFileSync } from "node:fs";
import { resolve } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { nvda, WindowsKeyCodes, WindowsModifiers } from "@guidepup/guidepup";
import { chromium, type Browser, type Page } from "playwright";
import { preview, type PreviewServer } from "vite";
import { afterAll, beforeAll, beforeEach, expect, inject } from "vitest";

const bringToFront = async (page: Page) => {
  await page.bringToFront();
  const title = await page.title();
  for (let attempt = 0; attempt < 10; attempt++) {
    await nvda.perform(nvda.keyboardCommands.reportTitle);
    if ((await nvda.lastSpokenPhrase()).includes(title)) return;
    await nvda.perform(
      { keyCode: [WindowsKeyCodes.Escape], modifiers: [WindowsModifiers.Alt] },
      { capture: false },
    );
    await wait(500);
  }
  throw new Error("The browser window did not come to the front");
};

const report = (line: string) => {
  console.log(line);
  const summary = process.env["GITHUB_STEP_SUMMARY"];
  if (summary) appendFileSync(summary, `${line}\n`);
};

const listen = async (label: string, act: () => Promise<void>) => {
  const before = (await nvda.spokenPhraseLog()).length;
  await act();
  await wait(1000);
  const heard = (await nvda.spokenPhraseLog()).slice(before).join(". ").replaceAll("\u00a0", " ");
  report(`| ${label} | ${heard.replaceAll("|", "\\|")} |`);
  return heard;
};

const expectWords = (key: string, heard: string, words: string[]) => {
  for (const word of words)
    expect.soft(heard.toLowerCase(), `after ${key}`).toContain(word.toLowerCase());
  return heard;
};

export function useScreenReader() {
  let server: PreviewServer;
  let browser: Browser;
  let page: Page;
  let shown: string;

  beforeAll(async () => {
    server = await preview({
      configFile: false,
      root: resolve(import.meta.dirname, `../../${inject("framework")}`),
      build: { outDir: "storybook-static" },
      logLevel: "error",
    });
    browser = await chromium.launch({ headless: false });
    page = await browser.newPage({ locale: "en-US" });
    await nvda.start({ capture: true });
  });

  beforeEach(({ task }) => {
    report(`\n### ${task.name}\n\n| Key | NVDA says |\n| --- | --- |`);
  });

  afterAll(async () => {
    await nvda.stop();
    await browser?.close();
    await server?.close();
  });

  const focus = async (target: string, ...words: string[]) => {
    const element = page.locator("#storybook-root").locator(target).first();
    const act = () => nvda.capture(() => element.focus());
    return expectWords("focus", await listen("Focus", async () => void (await act())), words);
  };

  return {
    focus,
    resize: async (width: number) => {
      await page.setViewportSize({ width, height: 720 });
      await wait(1000);
    },
    open: async (story: string, target: string, ...words: string[]) => {
      shown = story;
      const address = new URL("iframe.html", server.resolvedUrls!.local[0]);
      address.search = `viewMode=story&id=${story}`;
      await page.setViewportSize({ width: 1280, height: 720 });
      await page.goto(address.href);
      await page.locator("#storybook-root").locator(target).first().waitFor();
      await bringToFront(page);
      return focus(target, ...words);
    },
    press: async (key: string, ...words: string[]) =>
      expectWords(key, await listen(key, () => nvda.press(key)), words),
    type: async (text: string) =>
      void (await listen(text, async () => {
        await nvda.capture(() => page.keyboard.type(text, { delay: 50 }));
      })),
    enterFocusMode: async () =>
      void (await listen("NVDA+Space", () =>
        nvda.perform(nvda.keyboardCommands.toggleBetweenBrowseAndFocusMode),
      )),
    change: async (label: string, updatedArgs: Record<string, unknown>, ...words: string[]) =>
      expectWords(
        label,
        await listen(label, async () => {
          await nvda.capture(async () => {
            await page.evaluate(
              `__STORYBOOK_ADDONS_CHANNEL__.emit("updateStoryArgs", ${JSON.stringify({ storyId: shown, updatedArgs })})`,
            );
            await wait(2000);
          });
        }),
        words,
      ),
    hear: async (key: string, seconds: number) => {
      const heard = await listen(`${key}, then ${seconds} seconds`, async () => {
        await nvda.capture(async () => {
          await page.keyboard.press(key);
          await wait(seconds * 1000);
        });
      });
      report(`\n${heard.split(/\s+/).length} words`);
      return heard;
    },
  };
}
