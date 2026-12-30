import "@culmen/tokens/theme.css";
import { changedBy, type ComponentSpec } from "@culmen/core";
import type { BoardCard, BoardChangeDetails, BoardColumn } from "@culmen/core/engines/board";
import spec from "@culmen/core/specs/board";
import axe from "axe-core";
import { afterEach, describe, expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { openBoard } from "./samples/board.ts";
import { renderMarkup, structure, type Structure } from "./markup.ts";

export const boardFixture: { columns: BoardColumn[]; cards: BoardCard[] } = {
  columns: [
    { id: "todo", label: "To do" },
    { id: "doing", label: "In progress", limit: 1 },
    { id: "review", label: "In review" },
    { id: "done", label: "Done" },
  ],
  cards: [
    { id: "copy", label: "Write the email", column: "todo" },
    { id: "photos", label: "Choose photos", column: "todo" },
    { id: "page", label: "Build the page", column: "doing" },
    { id: "name", label: "Pick a name", column: "done" },
  ],
};

export interface BoardContract {
  class?: string;
  onCardsChange?: (cards: BoardCard[], details: BoardChangeDetails) => void;
  accepts?: (card: BoardCard, column: string) => boolean;
  onCardPress?: (card: BoardCard) => void;
}

export type Render = (props: BoardContract, container: HTMLElement) => () => void;

const ignored = new Set(["data-slot", "style"]);

const contract = (node: Structure): Structure => ({
  ...node,
  attributes: Object.fromEntries(
    Object.entries(node.attributes).filter(([name]) => !ignored.has(name)),
  ),
  children: node.children.map(contract),
});

const start = {
  "To do": ["Write the email", "Choose photos"],
  "In progress": ["Build the page"],
  "In review": [],
  Done: ["Pick a name"],
};

const watch = () => vi.fn<NonNullable<BoardContract["onCardsChange"]>>();

const drag = async (from: HTMLElement, to: HTMLElement) =>
  userEvent.dragAndDrop(from, to, { steps: 8 } as object);

const choose = async (label: string) => {
  const item = () =>
    [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find(
      (entry) => entry.textContent === label,
    );
  await expect.poll(item).toBeDefined();
  await userEvent.click(item()!);
};

const highlighted = () => document.activeElement!.textContent;

const heard = () =>
  [
    ...document.querySelectorAll(
      '[aria-live="assertive"], [role="alert"], [data-ui-sdk-announcer="assertive"]',
    ),
  ]
    .map((region) => region.textContent)
    .join(" ");

export function describeBoard(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: BoardContract = {}) => {
    const host = document.createElement("main");
    host.style.cssText = "inline-size: 64rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render(props, host));
    const root = host.querySelector<HTMLElement>(".culmen-board")!;
    const handle = (label: string) =>
      [...root.querySelectorAll<HTMLElement>(".culmen-board__handle")].find(
        (entry) => entry.textContent === label,
      )!;
    const shown = () =>
      Object.fromEntries(
        [...root.querySelectorAll(".culmen-board__column")].map((column) => [
          column.querySelector(".culmen-board__heading")!.textContent,
          [...column.querySelectorAll(".culmen-board__handle")].map((card) => card.textContent),
        ]),
      );
    const count = (at: number) => root.querySelectorAll(".culmen-board__count")[at]!.textContent;
    return { root, handle, shown, count };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  test.each(["light", "dark"])("Board passes axe in %s mode", async (mode) => {
    document.body.dataset.mode = mode;
    mount();
    const { violations } = await axe.run(document.body);
    expect(violations.map((violation) => violation.id)).toEqual([]);
  });

  describe("Board spec conformance", () => {
    test("renders the markup in the spec", () => {
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec as ComponentSpec)({}, expected));
      expect(contract(structure(mount().root))).toEqual(
        contract(structure(expected.firstElementChild!)),
      );
    });

    test("names each list after its column and says how full it is", () => {
      const { root, shown, count } = mount();
      expect(shown()).toEqual(start);
      const names = [...root.querySelectorAll("ul")].map(
        (list) => document.getElementById(list.getAttribute("aria-labelledby")!)!.textContent,
      );
      expect(names).toEqual(Object.keys(start));
      expect([count(0), count(1)]).toEqual(["2 cards", "1 of 1"]);
    });

    test("has two tab stops: a card and its menu", () => {
      const { root } = mount();
      const stops = [...root.querySelectorAll<HTMLElement>("a, button, [tabindex]")].filter(
        (element) => element.tabIndex >= 0,
      );
      expect(stops.map((stop) => stop.getAttribute("aria-label") ?? stop.textContent)).toEqual([
        "Write the email",
        "Move Write the email",
      ]);
    });

    test("defines every documented CSS variable and forwards class", () => {
      const { root } = mount({ class: "app-board" });
      const style = getComputedStyle(root);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
      expect(root.classList.contains("app-board")).toBe(true);
    });
  });

  describe.runIf(scripted)("Board behavior", () => {
    test("the arrow keys go to the cards beside, past an empty column", async () => {
      const { handle } = mount();
      handle("Write the email").focus();
      const visited: (string | null)[] = [];
      for (const key of [
        "ArrowDown",
        "ArrowDown",
        "ArrowRight",
        "ArrowRight",
        "ArrowLeft",
        "Home",
      ]) {
        await userEvent.keyboard(`{${key}}`);
        visited.push(document.activeElement!.textContent);
      }
      expect(visited).toEqual([
        "Choose photos",
        "Choose photos",
        "Build the page",
        "Pick a name",
        "Build the page",
        "Build the page",
      ]);
    });

    test("the keyboard moves a card, keeps its focus and makes one change", async () => {
      const onCardsChange = watch();
      const { handle, shown, count } = mount({ onCardsChange });
      handle("Write the email").focus();
      await userEvent.keyboard(" {ArrowRight}{ArrowDown}");
      expect(onCardsChange).not.toHaveBeenCalled();
      await userEvent.keyboard(" ");
      await expect.poll(shown).toMatchObject({
        "To do": ["Choose photos"],
        "In progress": ["Build the page", "Write the email"],
      });
      expect(count(1)).toBe("2 of 1, over the limit");
      expect(document.activeElement).toBe(handle("Write the email"));
      expect(onCardsChange).toHaveBeenCalledOnce();
      const [cards, details] = onCardsChange.mock.calls[0]!;
      expect(cards.find(({ id }) => id === "copy")!.column).toBe("doing");
      expect(details).toMatchObject({
        reason: "move-key",
        source: "keyboard",
        move: { card: "copy", from: "todo", to: "doing", index: 1, after: "page" },
      });
      expect(changedBy(details)).toBe("person");
    });

    test("Escape puts the card back and changes nothing", async () => {
      const onCardsChange = watch();
      const { handle, shown } = mount({ onCardsChange });
      handle("Choose photos").focus();
      await userEvent.keyboard(" {ArrowRight}{ArrowRight}");
      await expect.poll(() => shown()["In review"]).toEqual(["Choose photos"]);
      await userEvent.keyboard("{Escape}");
      await expect.poll(shown).toEqual(start);
      expect(document.activeElement).toBe(handle("Choose photos"));
      expect(onCardsChange).not.toHaveBeenCalled();
    });

    test("dragging moves a card into an empty column", async () => {
      const onCardsChange = watch();
      const { root, handle, shown } = mount({ onCardsChange });
      await drag(
        handle("Build the page"),
        root.querySelectorAll<HTMLElement>(".culmen-board__column")[2]!,
      );
      await expect.poll(shown).toEqual({
        ...start,
        "In progress": [],
        "In review": ["Build the page"],
      });
      expect(onCardsChange).toHaveBeenCalledOnce();
      expect(onCardsChange.mock.calls[0]![1]).toMatchObject({
        reason: "drag",
        source: "mouse",
        move: { card: "page", from: "doing", to: "review", index: 0 },
      });
      expect(document.querySelector("[data-drag-preview]")).toBeNull();
    });

    test("the menu moves a card and focus follows it", async () => {
      const onCardsChange = watch();
      const { root, handle, shown } = mount({ onCardsChange });
      await userEvent.click(root.querySelector('[aria-label="Move Choose photos"]')!);
      await choose("Move to Done");
      await expect.poll(shown).toMatchObject({ Done: ["Pick a name", "Choose photos"] });
      await expect.poll(() => document.activeElement).toBe(handle("Choose photos"));
      expect(onCardsChange.mock.calls[0]![1]).toMatchObject({
        reason: "item-press",
        move: { card: "photos", from: "todo", to: "done", index: 1, after: "name" },
      });
      await userEvent.click(root.querySelector('[aria-label="Move Choose photos"]')!);
      await choose("Move up");
      await expect.poll(shown).toMatchObject({ Done: ["Choose photos", "Pick a name"] });
    });

    test("the menu works from the keyboard, on its first use and after", async () => {
      const { root, handle, shown } = mount();
      const button = () => root.querySelector<HTMLElement>('[aria-label="Move Write the email"]')!;
      button().focus();
      await userEvent.keyboard("{Enter}");
      await expect.poll(highlighted).toBe("Move to In progress");
      await userEvent.keyboard("{Escape}");
      await expect.poll(() => document.activeElement).toBe(button());
      expect(shown()).toEqual(start);
      await userEvent.keyboard("{Enter}");
      await expect.poll(highlighted).toBe("Move to In progress");
      await userEvent.keyboard("{ArrowDown}{Enter}");
      await expect.poll(shown).toMatchObject({ "In review": ["Write the email"] });
      await expect.poll(() => document.activeElement).toBe(handle("Write the email"));
    });

    test("the menu says when a card has nowhere to go", async () => {
      const { root } = mount({ accepts: () => false });
      await userEvent.click(root.querySelector('[aria-label="Move Build the page"]')!);
      await expect
        .poll(() => document.querySelector('[role="menu"]')?.textContent)
        .toBe("Nowhere to move this card");
    });

    test("right-to-left turns the arrow keys around, for focus and for a held card", async () => {
      document.documentElement.dir = "rtl";
      onTestFinished(() => document.documentElement.removeAttribute("dir"));
      const { handle, shown } = mount();
      handle("Choose photos").focus();
      await userEvent.keyboard("{ArrowLeft}");
      expect(document.activeElement).toBe(handle("Build the page"));
      await userEvent.keyboard("{Enter}{ArrowLeft}{Enter}");
      await expect.poll(shown).toMatchObject({ "In review": ["Build the page"] });
    });

    test("a finger does not drag a card", async () => {
      const onCardsChange = watch();
      const { root, handle, shown } = mount({ onCardsChange });
      const from = handle("Build the page");
      const target = root.querySelectorAll(".culmen-board__column")[2]!.getBoundingClientRect();
      const at = from.getBoundingClientRect();
      const send = (type: string, x: number, y: number) =>
        from.dispatchEvent(
          new PointerEvent(type, {
            pointerType: "touch",
            pointerId: 7,
            isPrimary: true,
            button: 0,
            buttons: type === "pointerup" ? 0 : 1,
            clientX: x,
            clientY: y,
            bubbles: true,
            cancelable: true,
          }),
        );
      send("pointerdown", at.x + 5, at.y + 5);
      for (const part of [0.3, 0.6, 1])
        send("pointermove", at.x + (target.x + 40 - at.x) * part, target.y + 60);
      expect(document.querySelector("[data-drag-preview]")).toBeNull();
      send("pointerup", target.x + 40, target.y + 60);
      expect(shown()).toEqual(start);
      expect(onCardsChange).not.toHaveBeenCalled();
    });

    test("a refused change leaves every card where it was, twice in a row", async () => {
      const onCardsChange = watch().mockImplementation((_cards, details) => details.cancel());
      const { root, handle, shown } = mount({ onCardsChange });
      for (const calls of [1, 2]) {
        handle("Write the email").focus();
        await userEvent.keyboard(" {ArrowRight} ");
        await expect.poll(() => onCardsChange.mock.calls.length).toBe(calls);
        await expect.poll(shown).toEqual(start);
      }
      await drag(
        handle("Pick a name"),
        root.querySelectorAll<HTMLElement>(".culmen-board__column")[2]!,
      );
      await expect.poll(() => onCardsChange.mock.calls.length).toBe(3);
      await expect.poll(shown).toEqual(start);
    });

    test("a column that does not accept a card is skipped and not offered", async () => {
      const { root, handle, shown } = mount({ accepts: (_card, column) => column !== "doing" });
      handle("Write the email").focus();
      await userEvent.keyboard(" {ArrowRight} ");
      await expect.poll(shown).toMatchObject({ "In review": ["Write the email"] });
      await userEvent.click(root.querySelector('[aria-label="Move Choose photos"]')!);
      await expect.poll(() => document.querySelector('[role="menuitem"]')).not.toBeNull();
      expect(
        [...document.querySelectorAll('[role="menuitem"]')].map((item) => item.textContent),
      ).toEqual(["Move to In review", "Move to Done"]);
    });

    test("Enter and a click open a card, and Space still picks it up", async () => {
      const onCardPress = vi.fn<(card: BoardCard) => void>();
      const onCardsChange = watch();
      const { handle } = mount({ onCardPress, onCardsChange });
      await userEvent.click(handle("Pick a name"));
      await userEvent.keyboard("{Enter}");
      expect(onCardPress.mock.calls.map(([card]) => card.id)).toEqual(["name", "name"]);
      await userEvent.keyboard(" {ArrowLeft} ");
      await expect.poll(() => onCardsChange.mock.calls.length).toBe(1);
      expect(onCardPress).toHaveBeenCalledTimes(2);
    });

    test("each step is announced", async () => {
      const { handle } = mount();
      handle("Write the email").focus();
      await userEvent.keyboard(" ");
      await expect.poll(heard).toContain("Picked up Write the email, To do, position 1 of 2.");
      await userEvent.keyboard("{ArrowRight}");
      await expect.poll(heard).toContain("Write the email, In progress, position 1 of 2.");
      await userEvent.keyboard(" ");
      await expect
        .poll(heard)
        .toContain("Dropped Write the email in In progress, position 1 of 2.");
    });
  });
}

export type RenderShared = (
  board: ReturnType<typeof openBoard>["you"],
  container: HTMLElement,
) => () => void;

const hide = (event: Event) => event.stopImmediatePropagation();

export function describeSharedBoard(render: RenderShared) {
  const open = () => {
    const opened = openBoard();
    const host = document.createElement("main");
    host.style.inlineSize = "64rem";
    document.body.append(host);
    const dispose = render(opened.you, host);
    onTestFinished(() => {
      dispose();
      host.remove();
    });
    const part = (id: string, name: string) =>
      host.querySelector<HTMLElement>(`[data-card="${id}"] .culmen-board__${name}`);
    const shown = () =>
      Object.fromEntries(
        [...host.querySelectorAll(".culmen-board__column")].map((column) => [
          column.querySelector(".culmen-board__heading")!.textContent,
          [...column.querySelectorAll<HTMLElement>("[data-card]")].map(
            ({ dataset }) => dataset["card"],
          ),
        ]),
      );
    return { ...opened, host, part, shown };
  };

  describe("Board with others on it", () => {
    test("two people move cards while apart, and both moves stay", async () => {
      const { you, tom, part, shown, leave, comeBack } = open();
      leave();
      part("copy", "handle")!.focus();
      await userEvent.keyboard(" {ArrowRight} ");
      tom.move({ card: "photos", column: "done", index: 0 });
      comeBack();
      await expect.poll(shown).toEqual({
        "To do": [],
        "In progress": ["copy", "page"],
        Done: ["photos", "name"],
      });
      expect(tom.cards.records()).toEqual(you.cards.records());
      expect(document.activeElement).toBe(part("copy", "handle"));
      you.steps.undo();
      await expect.poll(shown).toMatchObject({ "To do": ["copy"], Done: ["photos", "name"] });
    });

    test("a card shows who is on it, and tells the others where the person is", async () => {
      const { you, tom, planner, part, host } = open();
      tom.people.moveTo({ card: "page" });
      planner.people.moveTo({ card: "page" });
      await expect.poll(() => part("page", "people")?.textContent).toBe("TomPlanner");
      const handle = part("page", "handle")!;
      const described = document.getElementById(
        handle.getAttribute("aria-describedby")!.split(" ").at(-1)!,
      );
      expect(described!.getAttribute("aria-label")).toBe("Also here: Tom, Planner");
      planner.people.moveTo(null);
      await expect.poll(() => part("page", "people")?.textContent).toBe("Tom");
      const placeOfYou = () => tom.people.others().find(({ id }) => id === "you")?.place ?? null;
      part("copy", "handle")!.focus();
      await expect.poll(placeOfYou).toEqual({ card: "copy" });
      you.applyMove({ card: "copy", from: "todo", to: "done", index: 0 });
      await expect
        .poll(() => host.querySelectorAll(".culmen-board__column")[2]!.textContent)
        .toContain("welcome");
      await expect.poll(placeOfYou).toEqual({ card: "copy" });
      await userEvent.click(part("copy", "move")!);
      await expect.element(page.getByRole("menu")).toBeVisible();
      await new Promise((resolve) => setTimeout(resolve, 100));
      expect(placeOfYou()).toEqual({ card: "copy" });
      await userEvent.keyboard("{Escape}");
      await expect.element(page.getByRole("menu")).not.toBeInTheDocument();
      (document.activeElement as HTMLElement).blur();
      await expect.poll(placeOfYou).toBeNull();
      const { violations } = await axe.run(document.body);
      expect(violations.map(({ id }) => id)).toEqual([]);
    });

    test("the focus goes to the next card when someone removes the card it is on", async () => {
      const { tom, part, host } = open();
      const after = { id: "two words", label: "Send it", column: "todo", order: "zz" };
      tom.cards.change([{ type: "added", id: after.id, after }]);
      tom.people.moveTo({ card: after.id });
      await expect.poll(() => part(after.id, "people")?.textContent).toBe("Tom");
      const [, described] = part(after.id, "handle")!.getAttribute("aria-describedby")!.split(" ");
      expect(document.getElementById(described!)).toBe(part(after.id, "people"));
      const placeOfYou = () => tom.people.others().find(({ id }) => id === "you")?.place ?? null;
      const remove = (id: string) => {
        const before = tom.cards.records().find((card) => card.id === id)!;
        tom.cards.change([{ type: "removed", id, before }]);
      };
      part("photos", "handle")!.focus();
      remove("photos");
      await expect.poll(() => document.activeElement).toBe(part(after.id, "handle"));
      await expect.poll(placeOfYou).toEqual({ card: after.id });
      remove(after.id);
      await expect.poll(() => document.activeElement).toBe(part("copy", "handle"));

      addEventListener("focusout", hide, true);
      onTestFinished(() => removeEventListener("focusout", hide, true));
      remove("copy");
      await expect.poll(placeOfYou).toBeNull();
      expect(host.querySelector(".culmen-board__empty")).not.toBeNull();
      expect(document.activeElement).toBe(document.body);
    });
  });
}
