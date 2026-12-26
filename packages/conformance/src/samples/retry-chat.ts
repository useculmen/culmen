import type { Source } from "@culmen/core";

export const question =
  "My upload gives up after the first failure. How do I retry it with backoff?";

export const reasoning =
  "The upload helper catches the first error and returns, so it never tries again. A loop that doubles the wait between attempts fixes it, and the last error should still reach the caller so the page can show it.";

export const code = `const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

export async function retry<T>(run: () => Promise<T>, attempts = 3) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await run();
    } catch (error) {
      if (attempt >= attempts) throw error;
      await wait(2 ** attempt * 100);
    }
  }
}`;

export const intro =
  "Your `catch` block returns after the first error, so the upload never runs again. Wrap the call in a helper that waits longer before each new attempt:";

export const answer = [
  intro,
  "",
  "```ts",
  code,
  "```",
  "",
  "Then call `retry(() => upload(file))`. With the default of three attempts:",
  "",
  "| Attempt | Then waits |",
  "|:--------|-----------:|",
  "| 1 | 200 ms |",
  "| 2 | 400 ms |",
  "| 3 | gives up |",
  "",
  "> Add some random jitter to the wait if many clients upload at once, so their retries do not arrive together.",
].join("\n");

export const steps = [
  "The upload stops because nothing tries it again. To fix it:",
  "",
  "1. Wrap the upload in a loop of **three attempts**.",
  "2. Double the wait after each failure, so a busy server gets a rest.",
  "3. Rethrow the last error with `throw error`, so the page can show it.",
  "",
  "Add some random jitter if many clients upload at once.",
].join("\n");

export const summary =
  "Retry the upload in a loop that doubles the wait after each failure, and rethrow the last error so the page can show it.";

export interface Turn {
  from: "user" | "assistant";
  text: string;
}

export const turns: Turn[] = [
  { from: "user", text: question },
  { from: "assistant", text: summary },
  { from: "user", text: "Should it also retry when the server answers 404?" },
  {
    from: "assistant",
    text: "No. A 4xx status means the request itself is wrong, so sending it again fails the same way. Retry network errors and 5xx answers only.",
  },
  { from: "user", text: "And when the server sends Retry-After?" },
  {
    from: "assistant",
    text: "Wait the number of seconds it names instead of your own delay, then count that as the next attempt.",
  },
];

export const followUps = [
  "Add jitter to the wait",
  "Write a test for retry",
  "Stop retrying on a 4xx",
  "Respect Retry-After",
];

export const sources = (prefix: string): Source[] => [
  {
    id: `${prefix}-source-1`,
    title: "Exponential backoff and jitter",
    url: "https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/",
  },
  {
    id: `${prefix}-source-2`,
    title: "setTimeout() global function",
    url: "https://developer.mozilla.org/en-US/docs/Web/API/Window/setTimeout",
    quote:
      "The setTimeout() method of the Window interface sets a timer which executes a function or specified piece of code once the timer expires.",
  },
  {
    id: `${prefix}-source-3`,
    title: "Retry-After header",
    url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Retry-After",
    quote:
      "The HTTP Retry-After response header indicates how long the user agent should wait before making a follow-up request.",
  },
];
