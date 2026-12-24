import type { ChatMessage, MessagePart } from "@culmen/core";
import type { AskModel } from "./models.ts";

interface Topic {
  matches: RegExp;
  reasoning: string;
  responses: Record<string, string>;
}

const topics: readonly Topic[] = [
  {
    matches: /\bname|call it|title/i,
    reasoning:
      "A name in a menu has a different job from a name in an announcement. People scan a menu for a word they already know.",
    responses: {
      swift: "**Export.** People already look for that word.",
      deep: "I would pick a name that says what happens:\n\n1. **Export** is the word people search for.\n2. **Download a copy** makes clear that the original stays.\n\nKeep a playful name for the announcement.",
      draft:
        "Three to try: **Pack up**, **Send out** and **Carry over**. The first is the friendliest.",
      small: "Call it **Export**.",
    },
  },
  {
    matches: /code|function|script|retry/i,
    reasoning:
      "The helper has to stop at some point, and waiting longer each time gives the server room to recover.",
    responses: {
      swift:
        "```ts\nexport const retry = async <T>(run: () => Promise<T>, attempts = 3): Promise<T> => {\n  for (let attempt = 1; ; attempt++) {\n    try {\n      return await run();\n    } catch (error) {\n      if (attempt === attempts) throw error;\n    }\n  }\n};\n```\n\nIt tries three times, then throws the last error.",
      deep: "```ts\nconst wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));\n\nexport const retry = async <T>(run: () => Promise<T>, attempts = 3): Promise<T> => {\n  for (let attempt = 1; ; attempt++) {\n    try {\n      return await run();\n    } catch (error) {\n      if (attempt === attempts) throw error;\n      await wait(2 ** attempt * 100);\n    }\n  }\n};\n```\n\nThe wait doubles after each attempt. Retry only calls that are safe to repeat.",
      draft: "Wrap the call in a loop that stops after three attempts and waits longer each time.",
      small: "Use a loop with `try` and `catch`, and stop after three attempts.",
    },
  },
  {
    matches: /plan|agenda|week|trip/i,
    reasoning: "Three fixed points leave room for the rest of the day.",
    responses: {
      swift: "- Morning: decide the one thing to finish.\n- Midday: do it.\n- Afternoon: show it.",
      deep: "| When | What | Why |\n| --- | --- | --- |\n| Morning | Agree on one goal | Everything else waits for it |\n| Midday | Work in pairs | Questions get answered at once |\n| Afternoon | Show the result | People leave with something done |",
      draft: "Start slowly, do the hard part before lunch, and end with something to show.",
      small: "One goal, one break, one demo.",
    },
  },
];

const sources = [
  {
    title: "Writing for interfaces",
    url: "https://developer.mozilla.org/en-US/docs/MDN/Writing_guidelines",
  },
  { title: "Plain language", url: "https://www.w3.org/WAI/tips/writing/" },
];

const pace: Record<string, number> = { swift: 25, deep: 45, draft: 35, small: 15 };

const textOf = ({ parts }: ChatMessage) =>
  parts.map((part) => (part.type === "text" ? part.text : "")).join("");

const wait = (time: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    signal.throwIfAborted();
    const stop = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", stop);
      resolve();
    }, time);
    signal.addEventListener("abort", stop, { once: true });
  });

const words = (text: string) => text.match(/\S+\s*/g) ?? [];

export const askSampleModel: AskModel = async function* ({ model, messages, useWeb, signal }) {
  const prompt = textOf(messages.at(-1)!);
  const files = messages.at(-1)!.parts.filter((part) => part.type === "file");
  const topic = topics.find(({ matches }) => matches.test(prompt));
  const received = files.length > 0 ? `I got ${files.map(({ name }) => name).join(", ")}. ` : "";
  const response =
    topic?.responses[model] ??
    `${received}This is a sample response, because no model is connected yet. Ask for a name, a plan or some code to see more, or connect a model in \`src/models\`.`;
  const parts: MessagePart[] = [];

  if (model === "deep" && topic) {
    let text = "";
    for (const word of words(topic.reasoning)) {
      await wait(pace.deep!, signal);
      text += word;
      yield [{ type: "reasoning", id: "reasoning", text, streaming: true }];
    }
    parts.push({ type: "reasoning", id: "reasoning", text, streaming: false });
  }

  if (useWeb) {
    const search = {
      type: "tool-call",
      id: "search",
      tool: "web_search",
      input: JSON.stringify({ query: prompt }),
    } as const;
    yield [...parts, { ...search, status: "running" }];
    await wait(900, signal);
    parts.push({ ...search, status: "done", output: `${sources.length} pages` });
  }

  let text = "";
  for (const word of words(response)) {
    await wait(pace[model] ?? 30, signal);
    text += word;
    yield [...parts, { type: "text", id: "text", text, streaming: true }];
  }
  parts.push({ type: "text", id: "text", text, streaming: false });
  if (useWeb)
    parts.push(
      ...sources.map((source, at) => ({ type: "source" as const, id: `source-${at}`, ...source })),
    );
  yield parts;
};
