import { createRequire } from "node:module";
import { join } from "node:path";
import { chromium, type Browser, type Page } from "playwright";
import { createServer, type ViteDevServer } from "vite";
import { afterAll, afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { getRouter } from "./router.tsx";

vi.setConfig({ testTimeout: 20_000 });

const axe = createRequire(import.meta.url).resolve("axe-core/axe.min.js");

let server: ViteDevServer;
let browser: Browser;
let page: Page;
let origin: string;
let warnings: string[];

const watch = (shown: Page) => {
  shown.on("console", (message) => {
    if (["warning", "error"].includes(message.type())) warnings.push(message.text());
  });
  shown.on("pageerror", ({ message }) => warnings.push(message));
};

const open = async (path: string) => {
  await page.goto(`${origin}${path}`, { waitUntil: "networkidle" });
};

const problems = () =>
  page.evaluate(async () => {
    await new Promise(requestAnimationFrame);
    await Promise.all(document.getAnimations().map(({ finished }) => finished.catch(() => {})));
    const { violations } = await (
      window as unknown as { axe: typeof import("axe-core") }
    ).axe.run();
    const { scrollWidth, clientWidth } = document.documentElement;
    return [
      ...violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ target }) => target).join()}`),
      ...(scrollWidth > clientWidth ? ["The page scrolls sideways"] : []),
    ];
  });

beforeAll(async () => {
  server = await createServer({
    root: join(import.meta.dirname, ".."),
    logLevel: "error",
    server: { host: "127.0.0.1", port: 0 },
  });
  await server.listen();
  origin = server.resolvedUrls!.local[0]!.replace(/\/$/, "");
  browser = await chromium.launch();
  const first = await browser.newPage();
  await first.goto(origin, { waitUntil: "networkidle", timeout: 0 });
  await first.close();
}, 120_000);

afterAll(async () => {
  await browser?.close();
  await server?.close();
});

beforeEach(async () => {
  warnings = [];
  page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.setDefaultTimeout(8000);
  watch(page);
});

afterEach(() => page.close());

const focused = () => page.evaluate(() => document.activeElement?.textContent);

const shown = (text: string) => page.getByRole("log").getByText(text).waitFor();

const failCalls = () => page.route("**/_serverFn/**", (route) => route.abort());

const screens: Record<string, { path: string; text: string }> = {
  "/": { path: "/?q=invoice", text: "2 found for “invoice”" },
  "/articles/$id": { path: "/articles/use-the-api", text: "The API allows 60 requests a minute." },
  "/ask": { path: "/ask", text: "The assistant answers from the articles" },
  "/contact": { path: "/contact", text: "We only use it to answer." },
  "/sign-in": { path: "/sign-in?failed=true", text: "The email or the password is not right." },
};

test("every page has a screen to check", () => {
  const paths = Object.keys(getRouter().routesByPath);
  expect(Object.keys(screens).toSorted()).toEqual(paths.toSorted());
});

test.for(Object.values(screens))(
  "$path is drawn on the server and fits a desktop and a phone in both modes",
  { timeout: 30_000 },
  async ({ path, text }) => {
    const html = await (await fetch(`${origin}${path}`)).text();
    expect(html.replaceAll("<!-- -->", "")).toContain(text);
    await open(path);
    await page.addScriptTag({ path: axe });
    const found: string[] = [];
    for (const width of [1280, 320])
      for (const colorScheme of ["light", "dark"] as const) {
        await page.setViewportSize({ width, height: 800 });
        await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
        for (const problem of await problems()) found.push(`${width} ${colorScheme}: ${problem}`);
      }
    expect(found).toEqual([]);
    expect(warnings).toEqual([]);
  },
);

test("a missing article answers with 404 and a way back", async () => {
  expect((await fetch(`${origin}/articles/none`)).status).toBe(404);
  await open("/articles/none");
  expect(await page.title()).toBe("Page not found · Help center");
  await page.getByRole("link", { name: "Show the articles" }).click();
  await expect.poll(focused).toBe("How can we help?");
});

test("an article sends its text without the script that draws it", async () => {
  const scripts: string[] = [];
  page.on("request", (request) => scripts.push(new URL(request.url()).pathname));
  await open("/articles/use-the-api");
  await page.getByRole("heading", { name: "Export your data with the API" }).waitFor();
  expect(await page.locator(".culmen-markdown [data-token]").count()).toBeGreaterThan(0);
  expect(scripts.filter((path) => path.includes("/dist/stack/"))).not.toEqual([]);
  expect(scripts.filter((path) => path.includes("/dist/markdown/"))).toEqual([]);
  expect(warnings).toEqual([]);
});

test("the search keeps its words in the address, and Back brings the old list", async () => {
  await open("/");
  await page.getByLabel("Search the articles").fill("password");
  await page.keyboard.press("Enter");
  await page.getByText("1 found for “password”").waitFor();
  expect(new URL(page.url()).searchParams.get("q")).toBe("password");
  await page.goBack();
  await page.getByText("6 articles").waitFor();
  expect(await page.getByLabel("Search the articles").inputValue()).toBe("");
  expect(warnings).toEqual([]);
});

test("a search for a number stays a search for that number", async () => {
  await open("/?q=0");
  await page.getByText("0 found for “0”").waitFor();
  await page.getByLabel("Search the articles").fill("2026");
  await page.keyboard.press("Enter");
  await page.getByText("0 found for “2026”").waitFor();
  expect(new URL(page.url()).search).toBe("?q=2026");
});

test("a page that does not load offers to try again", async () => {
  await open("/");
  await failCalls();
  await page.getByRole("link", { name: "Reset your password" }).click();
  await page.getByRole("heading", { name: "This page did not load" }).waitFor();
  await page.getByRole("link", { name: "Contact us" }).waitFor();
  await page.unroute("**/_serverFn/**");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect.poll(focused).toBe("Reset your password");
});

test("a message is sent without JavaScript, and never through the address", async () => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const plain = await context.newPage();
  await plain.goto(`${origin}/contact`);
  await plain.getByLabel("Email").fill("mona@example.com");
  await plain.getByLabel("Topic").selectOption("Billing");
  await plain.getByLabel("What happened?").fill("My invoice has the wrong address.");
  await plain.getByRole("button", { name: "Send" }).click();
  await plain.getByText("We have your message").waitFor();
  expect(new URL(plain.url()).search).toMatch(/^\?sent=H-\d{4}$/);
  await context.close();
});

test("a person signs in without JavaScript, and the password never shows in the address", async () => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const plain = await context.newPage();
  await plain.goto(`${origin}/sign-in`);
  for (const [password, address] of [
    ["hunter2", "/sign-in?failed=true"],
    ["correct horse", "/"],
  ] as const) {
    await plain.getByLabel("Email").fill("mona@example.com");
    await plain.getByLabel("Password", { exact: true }).fill(password);
    await plain.getByRole("button", { name: "Sign in" }).click();
    await plain.waitForURL(`${origin}${address}`);
  }
  await context.close();
});

test("another site cannot sign a person in", async () => {
  const body = new URLSearchParams({ email: "mona@example.com", password: "correct horse" });
  const answer = await fetch(`${origin}/sign-in`, {
    method: "POST",
    body,
    headers: { origin: "https://example.com" },
    redirect: "manual",
  });
  expect(answer.status).toBe(403);
});

test("what a person typed before the script loaded is still there to sign in with", async () => {
  const typed = Promise.withResolvers<void>();
  await page.route("**/*client-entry*", async (route) => {
    await typed.promise;
    await route.continue();
  });
  await page.goto(`${origin}/sign-in`, { waitUntil: "commit" });
  await page.getByLabel("Email").fill("mona@example.com");
  await page.getByLabel("Password", { exact: true }).fill("correct horse");
  typed.resolve();
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect.poll(focused).toBe("How can we help?");
  expect(warnings).toEqual([]);
});

test("the server answers at once to a very long email address", { timeout: 5000 }, async () => {
  const body = new URLSearchParams({
    email: `${"@.".repeat(20_000)} x`,
    topic: "Billing",
    text: "My invoice has the wrong address.",
  });
  const answer = await fetch(`${origin}/contact`, { method: "POST", body, redirect: "manual" });
  expect(answer.headers.get("location")).toBe("/contact?failed=true");
});

test("the server checks the contact form, and a right one gets a number", async () => {
  await open("/contact");
  await page.getByRole("button", { name: "Send" }).click();
  await page.getByRole("link", { name: "Choose a topic" }).click();
  expect(await page.evaluate(() => document.activeElement?.getAttribute("name"))).toBe("topic");
  await page.getByLabel("Email").fill("mona@example.com");
  await page.getByRole("button", { name: "Send" }).click();
  await expect.poll(focused).toMatch(/^(?!.*email).*Choose a topic/);
  await page.getByLabel("Topic").selectOption("Billing");
  await page.getByLabel("What happened?").fill("My invoice has the wrong address.");
  await page.getByRole("button", { name: "Send" }).click();
  await expect.poll(focused).toBe("We have your message");
  await page.getByRole("link", { name: "Contact us" }).click();
  await page.getByLabel("Email").waitFor();
  expect(warnings).toEqual([]);
});

test("the assistant streams an answer, and keeps it when the person comes back", async () => {
  await open("/ask");
  await page.getByRole("button", { name: "How do I invite people?" }).click();
  await page.getByRole("button", { name: "Stop" }).waitFor();
  await page.getByRole("link", { name: "Invite people to a workspace" }).click();
  await expect.poll(focused).toBe("Invite people to a workspace");
  await page.goBack();
  await shown("People join");
  expect(warnings).toEqual([]);
});

test("a stopped answer says so", async () => {
  await open("/ask");
  await page.getByRole("button", { name: "How do I invite people?" }).click();
  await page.getByText("People join").waitFor();
  await page.getByRole("button", { name: "Stop" }).click();
  await shown("Stopped.");
  await page.getByRole("button", { name: "Send" }).waitFor();
});

test("an answer that fails can be asked for again", async () => {
  await open("/ask");
  await failCalls();
  await page.getByRole("button", { name: "How do I invite people?" }).click();
  await shown("The answer did not arrive.");
  await page.unroute("**/_serverFn/**");
  await page.getByRole("button", { name: "Ask again" }).click();
  await shown("People join");
});

test("nothing goes to the support team until the person allows it", async () => {
  await open("/ask");
  await page.getByRole("textbox", { name: "Your question" }).fill("support");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Send it" }).click();
  await shown("Not sent. Write at least 10 characters about the problem.");
  await page.getByRole("button", { name: "Edit" }).click();
  await page.getByRole("log").getByRole("textbox").fill("My invoice has the wrong address.");
  await page.getByRole("button", { name: "Done" }).click();
  await failCalls();
  await page.getByRole("button", { name: "Send it" }).click();
  await page.getByRole("button", { name: "Send again" }).waitFor();
  await page.unroute("**/_serverFn/**");
  await page.getByRole("button", { name: "Send again" }).click();
  await shown("Sent. We answer by email within a day.");
  expect(await page.evaluate(() => document.activeElement?.getAttribute("role"))).toBe("log");
});

test("the conversation stays readable when the page is zoomed in", async () => {
  await page.setViewportSize({ width: 320, height: 256 });
  await open("/ask");
  const box = await page.getByRole("log").boundingBox();
  expect(box!.height).toBeGreaterThan(200);
});
