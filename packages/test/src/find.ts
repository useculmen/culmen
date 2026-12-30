import { page, utils, type Locator } from "vitest/browser";

export type Words = string | RegExp;

const pressable = [
  "button",
  "link",
  "menuitem",
  "menuitemcheckbox",
  "menuitemradio",
  "tab",
  "option",
  "checkbox",
  "radio",
  "switch",
];

const cells = ["gridcell", "columnheader", "treeitem"];

const fields = [
  "textbox",
  "searchbox",
  "combobox",
  "spinbutton",
  "slider",
  "checkbox",
  "radio",
  "switch",
  "radiogroup",
  "listbox",
  "group",
];

const places = [
  "dialog",
  "alertdialog",
  "region",
  "group",
  "form",
  "log",
  "navigation",
  "search",
  "article",
  "complementary",
  "tabpanel",
  "menu",
  "listbox",
  "table",
  "grid",
  "treegrid",
  "tree",
  "list",
];

export const textOf = (element: Element) =>
  (element.textContent ?? "").replaceAll(/\s+/g, " ").trim();

export const shown = (words: Words) => (typeof words === "string" ? `"${words}"` : String(words));

const isReachable = (element: Element) => !element.closest("[inert]");

export const describe = (element: Element) => {
  const [node] = utils.aria.generateAriaTree(element).children;
  return typeof node === "object" ? `${node.role} "${node.name}"` : element.localName;
};

const openModal = () =>
  [...document.querySelectorAll('[aria-modal="true"], dialog:modal')].filter(isVisible).at(-1);

export const screenText = (within: Element) => {
  const shownPart = (within === document.body && openModal()) || within;
  const lines = utils.aria.renderAriaTree(utils.aria.generateAriaTree(shownPart)).split("\n");
  const most = 60;
  return [
    ...lines.slice(0, most),
    ...(lines.length > most ? [`and ${lines.length - most} more lines`] : []),
  ].join("\n");
};

const named = (within: HTMLElement, roles: readonly string[], words: Words) => {
  const root = page.elementLocator(within);
  const find = (exact: boolean) =>
    roles
      .map((role) => root.getByRole(role, { name: words, exact }))
      .reduce((all: Locator, one) => all.or(one))
      .elements()
      .filter(isReachable) as HTMLElement[];
  const same = typeof words === "string" ? find(true) : [];
  return same.length > 0 ? same : find(false);
};

const isSameLink = (elements: readonly HTMLElement[]) =>
  elements.every(
    (element) =>
      element instanceof HTMLAnchorElement &&
      element.href === (elements[0] as HTMLAnchorElement).href,
  );

const onlyOne = (within: HTMLElement, words: Words, found: readonly HTMLElement[]) => {
  const outer = found.filter(
    (element) => !found.some((other) => other !== element && other.contains(element)),
  );
  const [first] = outer;
  if (!first)
    throw new Error(`Nothing here is named ${shown(words)}. What is here:\n${screenText(within)}`);
  if (outer.length > 1 && !isSameLink(outer)) {
    const where = outer.map((element) => {
      const place = element.parentElement?.closest(
        "section, form, dialog, [role], article, nav, li, tr",
      );
      return `- ${describe(element)}${place ? ` in ${describe(place)}` : ""}`;
    });
    throw new Error(
      `${outer.length} things are named ${shown(words)}. Say where with in():\n${where.join("\n")}`,
    );
  }
  return first;
};

const inTurn = (within: HTMLElement, words: Words, ...tiers: (readonly string[])[]) => {
  for (const roles of tiers) {
    const found = named(within, roles, words);
    if (found.length > 0) return onlyOne(within, words, found);
  }
  return onlyOne(within, words, []);
};

export const findControl = (within: HTMLElement, words: Words) =>
  inTurn(within, words, pressable, cells);

export const findField = (within: HTMLElement, words: Words) =>
  inTurn(within, words, fields, ["button"]);

const holds = (item: Element, words: string) =>
  [item, ...item.querySelectorAll("*")].some((element) => textOf(element) === words);

const withText = (within: HTMLElement, roles: readonly string[], words: Words) => {
  const items = roles
    .flatMap((role) =>
      page.elementLocator(within).getByRole(role).filter({ hasText: words }).elements(),
    )
    .filter(isReachable) as HTMLElement[];
  const whole = typeof words === "string" ? items.filter((item) => holds(item, words)) : [];
  return onlyOne(within, words, whole.length > 0 ? whole : items);
};

export const findPlace = (within: HTMLElement, words: Words) => {
  const found = named(within, places, words);
  return found.length > 0
    ? onlyOne(within, words, found)
    : withText(within, ["listitem", "row", "article"], words);
};

export const findRow = (within: HTMLElement, words: Words) => withText(within, ["row"], words);

export const optionsOf = (field: HTMLElement): HTMLElement => {
  const list = document.getElementById(field.getAttribute("aria-controls") ?? "");
  if (list && isVisible(list)) return list;
  throw new Error(`${describe(field)} shows no options.`);
};

export const findRole = (within: HTMLElement, role: string, words: Words) =>
  inTurn(within, words, [role]);

export const isVisible = (element: Element) =>
  element.checkVisibility({ opacityProperty: true, visibilityProperty: true });

const isSeen = (element: Element) => {
  const { width, height } = element.getBoundingClientRect();
  return isVisible(element) && width > 1 && height > 1;
};

const holdersOf = (within: HTMLElement, words: Words) =>
  page.elementLocator(within).getByText(words).elements() as HTMLElement[];

export const findText = (within: HTMLElement, words: Words) =>
  holdersOf(within, words).filter(isSeen);

export const missingText = (within: HTMLElement, words: Words) =>
  holdersOf(within, words).length > 0
    ? `${shown(words)} is here, but it does not show. Name its place with in() if only a screen reader reads it.`
    : `${shown(words)} is not here:\n${screenText(within)}`;

export const isNamed = (element: Element, words: Words) => {
  const [node] = utils.aria.generateAriaTree(element).children;
  if (typeof node !== "object") return false;
  return page
    .elementLocator(element.parentElement ?? element)
    .getByRole(node.role, { name: words })
    .elements()
    .includes(element as HTMLElement);
};
