import { sharedAnnouncer } from "@culmen/core";
import { userEvent } from "vitest/browser";
import { editCell, type CellEdit } from "./cells.ts";
import { enterValue, valueOf, type FieldValue } from "./fields.ts";
import {
  findControl,
  findField,
  findPlace,
  findRole,
  findText,
  missingText,
  describe,
  isNamed,
  isVisible,
  screenText,
  shown,
  type Words,
} from "./find.ts";
import { focused, isOff, reach, readyToPress, writeOver, type Hands } from "./hands.ts";
import { createRetry, wait } from "./retry.ts";

export interface PersonOptions {
  with?: Hands;
  patience?: number;
}

export type Answer = string | Readonly<Record<string, FieldValue>>;

export interface Person {
  in: (place: Words) => Person;
  press: (control: Words) => Promise<void>;
  cannotPress: (control: Words) => Promise<void>;
  enter: (fields: Readonly<Record<string, FieldValue>>) => Promise<void>;
  ask: (prompt: string) => Promise<void>;
  answer: (answer: Answer) => Promise<void>;
  editCell: (edit: CellEdit) => Promise<void>;
  close: () => Promise<void>;
  sees: (...texts: Words[]) => Promise<void>;
  doesNotSee: (...texts: Words[]) => Promise<void>;
  reads: (values: Readonly<Record<string, Words>>) => Promise<void>;
  hears: (text: Words) => Promise<void>;
  hasNotHeard: (text: Words) => Promise<void>;
  isOn: (name: Words) => Promise<void>;
}

const matches = (text: string, words: Words) =>
  typeof words === "string" ? text === words : words.test(text);

const requests = ".culmen-approval-request, .culmen-question, .culmen-request-form";

const prompts = ".culmen-prompt-input textarea, .culmen-prompt-editor [contenteditable='true']";

const layers = '[role="dialog"], [role="alertdialog"], [role="menu"]';

const oneOf = (within: HTMLElement, what: string, selector: string) => {
  const inside = [...within.querySelectorAll<HTMLElement>(selector)];
  const [first, ...others] = [...(within.matches(selector) ? [within] : []), ...inside].filter(
    (element) => isVisible(element) && !element.closest("[inert]"),
  );
  if (!first) throw new Error(`There is no ${what} here:\n${screenText(within)}`);
  if (others.length > 0)
    throw new Error(
      `There is more than one ${what}. Say where with in():\n${[first, ...others].map((one) => `- ${describe(one)}`).join("\n")}`,
    );
  return first;
};

const openRequest = (within: HTMLElement) =>
  oneOf(
    within.closest<HTMLElement>(requests) ?? within,
    "request that waits for an answer",
    `:is(${requests}):has(button:enabled, input:enabled, textarea:enabled)`,
  );

const topLayer = () => {
  const layer = [...document.querySelectorAll(layers)].filter(isVisible).at(-1);
  if (!layer) throw new Error("Nothing is open.");
  return layer;
};

const factOf = (within: HTMLElement, name: string) => {
  const row = within.closest('[role="row"], tr');
  const table = row?.closest<HTMLElement>('[role="grid"], [role="treegrid"], table');
  if (row && table) {
    const header = findRole(table, "columnheader", name);
    return row.children[[...header.parentElement!.children].indexOf(header)]!;
  }
  const term = [...within.querySelectorAll("dt")].find(
    (element) => valueOf(element) === name && isVisible(element),
  );
  return term?.nextElementSibling ?? findField(within, name);
};

const checkFocus = (words: Words) => {
  const element = focused();
  if (element === document.body) throw new Error("The focus is on nothing.");
  if (!isNamed(element, words)) throw new Error(`The focus is on ${describe(element)}.`);
};

const spoken = () =>
  sharedAnnouncer()
    .history()
    .map(({ text }) => text);

const createEars = () => {
  let last = spoken();
  let heard: string[] = [];
  return {
    listen: () => {
      const now = spoken();
      let same = Math.min(last.length, now.length);
      while (same > 0 && !last.slice(-same).every((text, at) => text === now[at])) same -= 1;
      heard.push(...now.slice(same));
      last = now;
      return heard;
    },
    forget: (words: Words) => {
      heard = heard.filter((text) => !matches(text, words));
    },
  };
};

const readingTime = (text: string) => Math.min(400 + text.length * 60, 8000);

const inWords = (value: unknown) =>
  typeof value === "string" || value instanceof RegExp ? shown(value) : JSON.stringify(value);

const messageOf = (cause: unknown) => (cause instanceof Error ? cause.message : String(cause));

export const createPerson = ({
  with: hands = "keyboard",
  patience = 5000,
}: PersonOptions = {}): Person => {
  const ears = createEars();
  const retry = createRetry(patience);

  const step =
    <A extends unknown[]>(name: string, run: (...args: A) => Promise<void>) =>
    async (...args: A) => {
      const { stack = "" } = new Error("called here");
      ears.listen();
      try {
        await run(...args);
      } catch (cause) {
        const message = `${name}(${args.map(inWords).join(", ")}): ${messageOf(cause)}`;
        const problem = new Error(message, { cause });
        problem.stack = `Error: ${message}${stack.slice(stack.indexOf("\n"))}`;
        throw problem;
      }
    };

  const pressOn = async (find: () => HTMLElement) => {
    const { element, press } = await retry(async () => {
      const found = find();
      return { element: found, press: await readyToPress(found, hands) };
    });
    await press();
    return element;
  };

  const enter = async (
    within: () => HTMLElement,
    fields: Readonly<Record<string, FieldValue>>,
  ): Promise<void> => {
    for (const [name, value] of Object.entries(fields)) {
      const field = await retry(() => findField(within(), name));
      await enterValue(field, value, { retry, press: pressOn });
    }
  };

  const at = (root: () => HTMLElement): Person => ({
    in: (place) => at(() => findPlace(root(), place)),

    press: step("press", async (control: Words) => {
      await pressOn(() => findControl(root(), control));
    }),

    cannotPress: step("cannotPress", (control: Words) =>
      retry(() => {
        const element = findControl(root(), control);
        if (!isOff(element)) throw new Error(`${describe(element)} can be pressed.`);
      }),
    ),

    enter: step("enter", (fields: Readonly<Record<string, FieldValue>>) => enter(root, fields)),

    ask: step("ask", async (prompt: string) => {
      const field = await retry(async () => {
        const found = oneOf(root(), "prompt", prompts);
        await reach(found);
        return found;
      });
      await writeOver(prompt);
      await userEvent.keyboard("{Enter}");
      await retry(() => {
        if (field.isConnected && valueOf(field) !== "")
          throw new Error("Enter did not send the prompt.");
      });
    }),

    answer: step("answer", async (answer: Answer) => {
      const request = await retry(() => openRequest(root()));
      const submit = () => pressOn(() => request.querySelector<HTMLElement>('[type="submit"]')!);
      if (typeof answer !== "string") {
        await enter(() => request, answer);
        await submit();
        return;
      }
      const pressed = await pressOn(() => findControl(request, answer));
      if (pressed.matches("input")) await submit();
      await wait(50);
      if (request.isConnected && request.hasAttribute("data-confirming"))
        await pressOn(() => pressed);
    }),

    editCell: step("editCell", async (edit: CellEdit) => {
      await editCell(root(), edit, retry);
    }),

    close: step("close", async () => {
      const layer = await retry(topLayer);
      const name = describe(layer);
      await userEvent.keyboard("{Escape}");
      await retry(() => {
        if (layer.isConnected && isVisible(layer)) throw new Error(`Escape did not close ${name}.`);
      });
    }),

    sees: step("sees", async (...texts: Words[]) => {
      for (const text of texts)
        await retry(() => {
          if (findText(root(), text).length === 0) throw new Error(missingText(root(), text));
        });
    }),

    doesNotSee: step("doesNotSee", async (...texts: Words[]) => {
      for (const text of texts)
        await retry(() => {
          const [found] = findText(root(), text);
          if (found) throw new Error(`${shown(text)} is here: ${describe(found)}`);
        });
    }),

    reads: step("reads", async (values: Readonly<Record<string, Words>>) => {
      for (const [name, value] of Object.entries(values))
        await retry(() => {
          const now = valueOf(factOf(root(), name));
          if (!matches(now, value)) throw new Error(`${name} is ${shown(now)}.`);
        });
    }),

    hears: step("hears", async (text: Words) => {
      const heard = () => ears.listen().filter((words) => matches(words, text));
      const first = await retry(() => {
        const [found] = heard();
        if (found !== undefined) return found;
        throw new Error(
          `It was not said. What was said: ${ears.listen().join(" / ") || "nothing"}`,
        );
      }, patience * 2);
      const until = performance.now() + patience * 2;
      let known: number;
      do {
        known = ears.listen().length;
        await wait(readingTime(ears.listen().at(-1)!) + 100);
      } while (ears.listen().length > known && performance.now() < until);
      const { length } = heard();
      ears.forget(text);
      if (length > 1) throw new Error(`It was said ${length} times: ${first}`);
    }),

    hasNotHeard: step("hasNotHeard", async (text: Words) => {
      const said = ears.listen().find((words) => matches(words, text));
      if (said !== undefined) throw new Error(`It was said: ${said}`);
    }),

    isOn: step("isOn", (name: Words) => retry(() => checkFocus(name))),
  });

  return at(() => document.body);
};
