import { sharedAnnouncer, type ChangeDetails, type LoadStatus } from "@culmen/core";
import { createOperator, type Operator } from "@culmen/core/engines/bridge";
import type {
  NotificationAnswer,
  NotificationChoiceChange,
  NotificationTopic,
  NotificationWay,
} from "@culmen/core/engines/notifications";
import spec from "@culmen/core/specs/notification-settings";
import { afterEach, describe, expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { renderMarkup } from "./markup.ts";
import { expectNoAxeViolations } from "./overlay.ts";
import {
  longNotificationTopics,
  longNotificationWays,
  withChoice,
} from "./samples/notification-settings.ts";
import { describeStatic, type StaticContract } from "./static.ts";

export type NotificationSettingsContract = Omit<StaticContract<typeof spec>, "children"> & {
  label: string;
  ways: readonly NotificationWay[];
  topics: readonly NotificationTopic[];
  onChoiceChange?: (change: NotificationChoiceChange, details: ChangeDetails) => NotificationAnswer;
  status?: LoadStatus;
  onRetry?: () => void;
  operator?: Operator;
  actionNoun?: string;
  headingLevel?: 2 | 3;
};

export type Render = (
  props: NotificationSettingsContract,
  container: HTMLElement,
) => { set: (next: Partial<NotificationSettingsContract>) => void; dispose: () => void };

const ways: readonly NotificationWay[] = [
  { value: "app", label: "In app" },
  { value: "email", label: "Email" },
];

const topics: readonly NotificationTopic[] = [
  {
    id: "mentions",
    label: "Mentions",
    description: "Someone writes your name.",
    choices: [
      { way: "app", isOn: true },
      { way: "email", isOn: false },
    ],
  },
  {
    id: "sign-ins",
    label: "New sign-ins",
    description: "Your account opens on a new device.",
    group: "Account",
    choices: [{ way: "email", isOn: false, fixed: "Email is off for your organization." }],
  },
];

const topicsOff = topics.map((topic) => ({
  ...topic,
  choices: topic.choices.map((choice) => ({ ...choice, isOn: false })),
}));

const base: NotificationSettingsContract = {
  label: "Notifications",
  ways,
  topics,
  onChoiceChange: () => {},
};

export const renderNotificationSettingsMarkup: Render = ({ class: name }, container) => ({
  set: () => {},
  dispose: renderMarkup(spec)({ ...(name && { class: name }) }, container),
});

const speech = { timeout: 5000 };

const heard = () =>
  sharedAnnouncer()
    .history()
    .map(({ text, priority }) => `${priority}: ${text}`);

const part = (from: ParentNode, name: string) =>
  from.querySelector<HTMLElement>(`.culmen-notification-settings__${name}`);

const parts = (from: ParentNode, name: string) => [
  ...from.querySelectorAll<HTMLElement>(`.culmen-notification-settings__${name}`),
];

const textOf = (from: Element, attribute: string) =>
  (from.getAttribute(attribute) ?? "")
    .split(" ")
    .map((id) => document.getElementById(id)?.textContent)
    .join(" ");

const rowOf = (label: string) =>
  parts(document, "row").find((row) => part(row, "label")!.textContent === label)!;

const box = (topic: string, way: string) =>
  [...rowOf(topic).querySelectorAll("input")].find(
    ({ labels }) => labels![0]!.textContent === way,
  )!;

const isBusy = (topic: string) => rowOf(topic).closest("li")!.ariaBusy === "true";

const middle = (element: Element) => {
  const { left, width } = element.getBoundingClientRect();
  return Math.round(left + width / 2);
};

const hostOf = (inlineSize: string) => {
  const host = document.body.appendChild(document.createElement("main"));
  host.style.inlineSize = inlineSize;
  return host;
};

const refusal = "Only an owner can turn this on.";

export function describeNotificationSettings(render: Render, { scripted = true } = {}) {
  const drawn = (props: Partial<NotificationSettingsContract>, container: HTMLElement) =>
    render({ ...base, topics: topicsOff, ...props }, container).dispose;
  const mountStatic = describeStatic<typeof spec, StaticContract<typeof spec>>(
    spec,
    drawn,
    {},
    (props, container) =>
      renderNotificationSettingsMarkup({ ...base, ...props }, container).dispose,
  );

  describe("NotificationSettings layout", () => {
    test("puts each checkbox under the name of its way, in every group", () => {
      const root = mountStatic({}, hostOf("36rem"));
      const [app, email] = parts(root, "column");
      const [first, second] = parts(root, "row").map((row) => [...row.querySelectorAll("input")]);
      expect(middle(first![0]!)).toBe(middle(app!));
      expect(middle(first![1]!)).toBe(middle(email!));
      expect(middle(second![0]!)).toBe(middle(email!));
      expect(part(root, "none")!.checkVisibility()).toBe(true);
      expect(root.querySelector(".culmen-checkbox__label")!.clientWidth).toBeLessThan(2);
    });

    test("shows the name beside each checkbox in a narrow space", () => {
      const root = mountStatic({}, hostOf("18rem"));
      expect(part(root, "header")!.checkVisibility()).toBe(false);
      expect(part(root, "none")!.checkVisibility()).toBe(false);
      expect(root.querySelector(".culmen-checkbox__label")!.clientWidth).toBeGreaterThan(20);
      expect(root.scrollWidth).toBe(root.clientWidth);
    });
  });

  describe.runIf(scripted)("NotificationSettings behavior", () => {
    let current: ReturnType<Render> | undefined;

    const mount = (props: Partial<NotificationSettingsContract> = {}, inlineSize = "36rem") => {
      const host = hostOf(`min(${inlineSize}, 100%)`);
      document.body.classList.add("culmen");
      current = render({ ...base, ...props }, host);
      return {
        root: host.querySelector<HTMLElement>(".culmen-notification-settings")!,
        set: current.set,
      };
    };

    afterEach(() => {
      current?.dispose();
      current = undefined;
      document.body.replaceChildren();
      Reflect.deleteProperty(document, Symbol.for("@culmen/core/announcer"));
    });

    test("names each topic and each checkbox, and describes the topic", () => {
      mount();
      const row = rowOf("Mentions");
      expect(row.role).toBe("group");
      expect(textOf(row, "aria-labelledby")).toBe("Mentions");
      expect(textOf(row, "aria-describedby")).toBe("Someone writes your name.");
      expect([...row.querySelectorAll("input")].map(({ checked }) => checked)).toEqual([
        true,
        false,
      ]);
      expect(box("Mentions", "Email").labels![0]!.textContent).toBe("Email");
    });

    test("shows a choice at once, says that the row is busy and follows the app", async () => {
      const { promise, resolve } = Promise.withResolvers<void>();
      const onChoiceChange = vi.fn((_: NotificationChoiceChange, details: ChangeDetails) => {
        expect(details.reason).toBe("choice-press");
        return promise;
      });
      const { set } = mount({ onChoiceChange });
      box("Mentions", "Email").focus();
      await userEvent.keyboard(" ");
      const change = { topic: "mentions", way: "email", isOn: true };
      expect(onChoiceChange.mock.calls.map(([given]) => given)).toEqual([change]);
      expect(box("Mentions", "Email").checked).toBe(true);
      expect(isBusy("Mentions")).toBe(true);
      expect(isBusy("New sign-ins")).toBe(false);
      set({ topics: withChoice(topics, change) });
      resolve();
      await expect.poll(() => isBusy("Mentions")).toBe(false);
      expect(box("Mentions", "Email").checked).toBe(true);
      expect(document.activeElement).toBe(box("Mentions", "Email"));
      expect(heard()).toEqual([]);
    });

    test("goes back to what the app holds when the app keeps its topics", async () => {
      mount({ onChoiceChange: () => {} });
      await userEvent.click(box("Mentions", "Email"));
      await expect.poll(() => box("Mentions", "Email").checked).toBe(false);
      expect(part(document, "problem")).toBeNull();
    });

    test.each<[string, () => NotificationAnswer, string]>([
      ["a refusal", () => ({ error: refusal }), refusal],
      ["a late refusal", async () => ({ error: refusal }), refusal],
      ["a rejection", () => Promise.reject(new Error("offline")), "This was not saved. Try again."],
      [
        "an error in the handler",
        () => {
          throw new Error("offline");
        },
        "This was not saved. Try again.",
      ],
    ])("takes the choice back after %s, and says why", async (_, onChoiceChange, reason) => {
      const report = vi.spyOn(globalThis, "reportError").mockImplementation(() => {});
      onTestFinished(() => report.mockRestore());
      const { set } = mount({ onChoiceChange });
      const email = box("Mentions", "Email");
      email.focus();
      await userEvent.keyboard(" ");
      await expect.poll(() => part(rowOf("Mentions"), "problem")?.textContent).toBe(reason);
      expect(email.checked).toBe(false);
      expect(isBusy("Mentions")).toBe(false);
      expect(document.activeElement).toBe(email);
      expect(textOf(email, "aria-describedby")).toBe(reason);
      expect(box("Mentions", "In app").hasAttribute("aria-describedby")).toBe(false);
      await expectNoAxeViolations();
      await expect.poll(heard, speech).toEqual([`now: ${reason}`]);
      set({ onChoiceChange: () => {} });
      await userEvent.keyboard(" ");
      await expect.poll(() => part(document, "problem")).toBeNull();
    });

    test("sends the newest of quick presses on one checkbox, one at a time", async () => {
      const answers: (() => void)[] = [];
      const sent: boolean[] = [];
      mount({
        onChoiceChange: ({ isOn }) => {
          sent.push(isOn);
          return new Promise<void>((resolve) => answers.push(resolve));
        },
      });
      const app = box("Mentions", "In app");
      await userEvent.click(app);
      await userEvent.click(app);
      expect(app.checked).toBe(true);
      await userEvent.click(app);
      await userEvent.click(app);
      expect(sent).toEqual([false]);
      answers[0]!();
      await expect.poll(() => sent).toEqual([false, true]);
      expect(app.checked).toBe(true);
      expect(isBusy("Mentions")).toBe(true);
      answers[1]!();
      await expect.poll(() => isBusy("Mentions")).toBe(false);
      expect(sent).toEqual([false, true]);
    });

    test("a canceled change changes and says nothing", async () => {
      mount({
        onChoiceChange: (_, details) => {
          details.cancel();
          return { error: refusal };
        },
      });
      await userEvent.click(box("Mentions", "Email"));
      await expect.poll(() => box("Mentions", "Email").checked).toBe(false);
      expect(part(document, "problem")).toBeNull();
      expect(heard()).toEqual([]);
    });

    test("keeps a fixed choice, and says why it is fixed", async () => {
      const onChoiceChange = vi.fn();
      mount({ onChoiceChange });
      const fixed = box("New sign-ins", "Email");
      expect(fixed.ariaDisabled).toBe("true");
      expect(textOf(fixed, "aria-describedby")).toBe("Email is off for your organization.");
      fixed.focus();
      expect(document.activeElement).toBe(fixed);
      await userEvent.keyboard(" ");
      await userEvent.click(fixed, { force: true });
      await expect.poll(() => fixed.checked).toBe(false);
      expect(onChoiceChange).not.toHaveBeenCalled();
    });

    test("shows a reason that two ways share once", () => {
      mount({
        topics: [
          {
            id: "a",
            label: "Billing",
            choices: ways.map(({ value }) => ({ way: value, isOn: true, fixed: "Always on." })),
          },
        ],
      });
      expect(parts(document, "reason").map(({ textContent }) => textContent)).toEqual([
        "Always on.",
      ]);
      expect(textOf(box("Billing", "In app"), "aria-describedby")).toBe("Always on.");
      expect(textOf(box("Billing", "Email"), "aria-describedby")).toBe("Always on.");
    });

    test("draws no checkbox for a way that a topic cannot use", () => {
      mount({
        topics: [
          ...topics,
          { id: "none", label: "Backups", choices: [] },
          { id: "old", label: "Digest", choices: [{ way: "fax", isOn: true }] },
        ],
      });
      const signIns = rowOf("New sign-ins");
      expect(signIns.querySelectorAll("input")).toHaveLength(1);
      expect(part(signIns, "none")!.ariaHidden).toBe("true");
      for (const label of ["Backups", "Digest"]) {
        expect(rowOf(label).querySelectorAll("input")).toHaveLength(0);
        expect(parts(rowOf(label), "none")).toHaveLength(2);
      }
    });

    test("only shows the choices without a handler", async () => {
      mount({ onChoiceChange: undefined as never });
      const app = box("Mentions", "In app");
      expect(app.ariaDisabled).toBe("true");
      app.focus();
      await userEvent.keyboard(" ");
      await expect.poll(() => app.checked).toBe(true);
      expect(document.activeElement).toBe(app);
    });

    test("puts topics under the name of their group", () => {
      const { root, set } = mount({ headingLevel: 2 });
      expect([...root.querySelectorAll("h2")].map(({ textContent }) => textContent)).toEqual([
        "Account",
      ]);
      const [first, second] = parts(root, "list");
      expect(first!.hasAttribute("aria-labelledby")).toBe(false);
      expect(textOf(second!, "aria-labelledby")).toBe("Account");
      set({ headingLevel: 3 });
      expect(root.querySelector("h3")!.textContent).toBe("Account");
    });

    test("says that it is empty, loading or not loaded", async () => {
      const onRetry = vi.fn();
      const { root, set } = mount({ topics: [] });
      expect(root.ariaLabel).toBe("Notifications");
      expect(root.textContent).toBe("There is nothing to set yet.");
      set({ status: "running" });
      expect(root.ariaBusy).toBe("true");
      set({ status: "failed", onRetry });
      await userEvent.click(root.querySelector("button")!);
      expect(onRetry).toHaveBeenCalledTimes(1);
    });

    test("an agent reads the choices as they show, and finds nothing to press", async () => {
      const operator = createOperator({ allow: () => true });
      onTestFinished(() => operator.destroy());
      const { root } = mount({
        operator,
        actionNoun: "Team",
        onChoiceChange: () => new Promise(() => {}),
      });
      await userEvent.click(box("Mentions", "Email"));
      const agent = operator.agent({ id: "helper" });
      const tool = agent.tools().find(({ name }) => name === "readTeamSettings")!;
      expect(await tool.run({})).toMatchObject({
        ok: true,
        result: {
          topics: [
            {
              id: "mentions",
              ways: [
                { way: "app", isOn: true },
                { way: "email", label: "Email", isOn: true },
              ],
            },
            { id: "sign-ins", group: "Account", ways: [{ fixed: expect.any(String) }] },
          ],
        },
      });
      await expect.poll(() => root.hasAttribute("data-agent-hidden")).toBe(true);
      expect(agent.snapshot().filter(({ label }) => label === "Email")).toEqual([]);
    });

    test("equal copies of the topics and ways replace no element", () => {
      const { root, set } = mount();
      const before = [...root.querySelectorAll("*")];
      set({ topics: structuredClone(topics), ways: structuredClone(ways) });
      expect(before.filter((element) => !element.isConnected)).toEqual([]);
    });

    test.each(["18rem", "30rem", "44rem"])("keeps four long ways inside %s", async (width) => {
      const { root } = mount({ ways: longNotificationWays, topics: longNotificationTopics }, width);
      expect(root.scrollWidth).toBe(root.clientWidth);
      const edge = root.getBoundingClientRect().right + 1;
      const outside = [...root.querySelectorAll("input, span")].filter(
        (element) => element.getBoundingClientRect().right > edge,
      );
      expect(outside).toEqual([]);
      await expectNoAxeViolations();
    });
  });
}
