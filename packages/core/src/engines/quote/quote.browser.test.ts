import { afterEach, expect, test, vi } from "vitest";
import { placePassageControl } from "../../annotations.ts";
import { drawMath, type MathRenderer } from "../../math.ts";
import { quoteToMarkdown, selectedMessage } from "./index.ts";

const log = document.createElement("div");

const show = (html: string) => {
  log.innerHTML = html;
  document.body.append(log);
};

const textAt = (text: string) => {
  const walker = document.createTreeWalker(log, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    const at = node.data.indexOf(text);
    if (at !== -1) return { node, start: at, end: at + text.length };
  }
  throw new Error(`no ${text}`);
};

const select = (first: string, last = first) => {
  const from = textAt(first);
  const to = textAt(last);
  getSelection()!.setBaseAndExtent(from.node, from.start, to.node, to.end);
  return getSelection()!.getRangeAt(0);
};

const quoted = (html: string, first: string, last?: string) => {
  show(html);
  return quoteToMarkdown(select(first, last));
};

const lineOf = (text: string) => select(text).getBoundingClientRect();

const message = (html: string, rest = "") =>
  `<article class="culmen-message"${rest}><span class="culmen-message__author">Ada</span><div class="culmen-message__content">${html}</div></article>`;

afterEach(() => {
  getSelection()!.removeAllRanges();
  log.remove();
  log.removeAttribute("style");
  vi.restoreAllMocks();
});

test("keeps paragraphs, lines and marks apart", () => {
  const html = "<h2>Plan</h2><p>Wait <strong>longer</strong> each time.</p><p>Then<br>stop.</p>";
  expect(quoted(html, "Plan", "stop.")).toBe(
    "## Plan\n\nWait **longer** each time.\n\nThen\nstop.",
  );
  expect(quoted(html, "each", "Then")).toBe("each time.\n\nThen");
  expect(quoted(html, "long")).toBe("long");
});

test("keeps the lines of plain text that the page keeps", () => {
  const html = `<div style="white-space: pre-wrap">First line\n  second line</div>`;
  expect(quoted(html, "First line\n  second line")).toBe("First line\n  second line");
});

test("quotes part of a list with its marks, numbers and boxes", () => {
  const steps = `<ol start="3"><li>Read</li><li>Write<ul><li>Tests</li></ul></li><li>Send</li></ol>`;
  expect(quoted(steps, "Write", "Send")).toBe("4. Write\n   - Tests\n5. Send");
  expect(quoted(steps, "Write")).toBe("Write");
  const tasks = `<ul><li><input type="checkbox" checked>Done</li><li><input type="checkbox">Next</li></ul>`;
  expect(quoted(tasks, "Done", "Next")).toBe("- Done\n- [ ] Next");
});

test("quotes code in a fence, or in backticks when it is one line", () => {
  const block = `<pre><code data-language="ts">const a = 1;\n  const b = 2;\n</code></pre>`;
  expect(quoted(block, "const a = 1;\n  const b = 2;")).toBe(
    "```ts\nconst a = 1;\n  const b = 2;\n```",
  );
  expect(quoted(block, "a = 1")).toBe("`a = 1`");
  expect(quoted("<p>Call <code>retry()</code> now</p>", "retry")).toBe("`retry`");
  const figure = `<p>So:</p><figure class="culmen-code-block"><figcaption class="culmen-code-block__header"><span class="culmen-code-block__language">py</span><button>Copy</button></figcaption><pre><code><span data-line="1">a = 1</span><span data-line="2">b = 2</span></code></pre></figure>`;
  expect(quoted(figure, "So:", "b = 2")).toBe("So:\n\n```py\na = 1\nb = 2\n```");
});

test("quotes one cell as text and several as rows under their header", () => {
  const table = `<table><thead><tr><th>Try</th><th>Wait</th></tr></thead><tbody><tr><td>1</td><td>200 ms</td></tr><tr><td>2</td><td>400 ms</td></tr></tbody></table>`;
  expect(quoted(table, "400 ms")).toBe("400 ms");
  expect(quoted(table, "2", "400 ms")).toBe(
    "| Try | Wait |\n| --- | --- |\n| 1 | 200 ms |\n| 2 | 400 ms |",
  );
});

test("quotes the TeX of a formula, all of it when part of it is selected", () => {
  const renderer: MathRenderer = {
    renderToString: () => "<math><mfrac><mi>a</mi><mi>b</mi></mfrac></math>",
  };
  const formula = (tex: string, isDisplay = false) =>
    `<span class="culmen-markdown__formula">${drawMath(renderer, tex, isDisplay)!.outerHTML}</span>`;
  const html = `<p>So ${formula("\\frac{a}{b}")} holds</p>`;
  expect(quoted(html, "So", "holds")).toBe("So $\\frac{a}{b}$ holds");
  expect(quoted(html, "b", "holds")).toBe("$\\frac{a}{b}$ holds");
  expect(quoted(html, "a")).toBe("$\\frac{a}{b}$");
  expect(quoted(`<div>${formula("a % half\n+ b", true)}</div>`, "a", "b")).toBe(
    "$$a % half\n+ b$$",
  );
  expect(quoted(`<p><span class="culmen-markdown__formula">$x^2$</span></p>`, "x")).toBe("$x^2$");
});

test("finds a selection inside one message only", () => {
  show(
    `<p>Today</p>${message("<p>Hello there</p>")}<p>Later</p>${message("<p>Fine</p>")}${message("<p>Soon</p>", " data-streaming")}`,
  );
  const content = log.querySelector<HTMLElement>(".culmen-message__content")!;
  select("Hello");
  expect(selectedMessage(log)).toMatchObject({ content, passage: { start: 0, end: 5 } });
  select("Ada", "Hello");
  expect(selectedMessage(log)?.passage.quote).toBe("Hello");
  for (const [first, last] of [
    ["Hello", "Fine"],
    ["Today", "Hello"],
    ["there", "Later"],
    ["Later", "Later"],
    ["Ada", "Ada"],
    ["Soon", "Soon"],
  ] as const) {
    select(first, last);
    expect(selectedMessage(log), `${first} to ${last}`).toBeNull();
  }
});

test("takes a paragraph that a triple click selects up to the start of the next one", () => {
  show(`${message("<p>Hello</p>")}<p>Later</p>`);
  const { node } = textAt("Hello");
  getSelection()!.setBaseAndExtent(node, 0, log.lastElementChild!, 0);
  expect(selectedMessage(log)?.passage.quote).toBe("Hello");
});

test("takes nothing from a field in a message", () => {
  show(message(`<div contenteditable="true">Draft</div>`));
  select("Draft");
  expect(selectedMessage(log)).toBeNull();
});

test("places the control clear of the text, inside the log or under it on a touch screen", () => {
  show(message("<p>First</p><p>Last</p>"));
  log.style.cssText =
    "position: fixed; inset: 200px auto auto 0; inline-size: 300px; block-size: 160px; overflow: auto";
  const [first, last] = log.querySelectorAll("p");
  first!.style.cssText = "margin: 0; block-size: 400px";
  last!.style.cssText = "margin: 0";
  const control = document.createElement("button");
  control.style.cssText = "position: fixed; inline-size: 60px; block-size: 30px";
  log.after(control);
  const origin = document.createElement("div");
  origin.style.cssText = "position: fixed; inset: 0";
  log.after(origin);
  const place = (text: string) => {
    select(text);
    const { content, passage } = selectedMessage(log)!;
    placePassageControl(control, content, origin, passage, { log });
    const { top, bottom } = control.getBoundingClientRect();
    return { top, bottom, isShown: control.style.visibility === "visible" };
  };
  expect(place("First").top).toBe(lineOf("First").bottom + 8);
  expect(place("Last").isShown).toBe(false);
  log.scrollTop = log.scrollHeight;
  expect(place("Last").bottom).toBe(lineOf("Last").top - 8);
  expect(place("First").isShown).toBe(false);
  vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList);
  expect(place("Last").top).toBe(lineOf("Last").bottom + 48);
  vi.restoreAllMocks();
  log.style.blockSize = "1.5em";
  log.scrollTop = log.scrollHeight;
  expect(place("Last")).toMatchObject({ isShown: true, top: lineOf("Last").bottom + 8 });
  control.remove();
  origin.remove();
});
