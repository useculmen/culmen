import "@culmen/css/tree.css";
import { describeTree, treeFixture } from "@culmen/conformance/tree";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, onTestFinished, test } from "vitest";
import { userEvent } from "vitest/browser";
import { Tree, type TreeItemData, type TreeRootProps } from "./tree.tsx";

describeTree((props, container) => {
  const dispose = render(
    () => (
      <Tree.Root
        aria-label="Files"
        items={props.defaultItems ? undefined! : treeFixture}
        defaultExpanded={["src"]}
        defaultValue={props.mode === "none" ? null : "index"}
        {...props}
      />
    ),
    container,
  );
  flush();
  return dispose;
});

const files: TreeItemData[] = [
  {
    value: "docs",
    label: "docs",
    children: [
      { value: "guide", label: "guide.md" },
      { value: "api", label: "api.md" },
    ],
  },
  { value: "src", label: "src", children: [{ value: "main", label: "main.ts" }] },
  { value: "notes", label: "notes.md" },
];

const outlineOf = (items: readonly TreeItemData[]): string =>
  items
    .map(({ value, children }) => (children ? `${value}(${outlineOf(children)})` : value))
    .join(" ");

interface Options extends Pick<TreeRootProps, "accepts" | "defaultExpanded"> {
  isLate?: boolean;
  copies?: boolean;
}

const renderTree = ({ isLate, copies, ...props }: Options = {}) => {
  const host = document.body.appendChild(document.createElement("div"));
  const [items, setItems] = createSignal(files);
  const answers: TreeItemData[][] = [];
  const set = (next: TreeItemData[]) => {
    setItems(next);
    flush();
  };
  const dispose = render(
    () => (
      <Tree.Root
        aria-label="Files"
        defaultExpanded={["docs", "src"]}
        {...props}
        items={items()}
        onItemsChange={(next) => {
          answers.push(next);
          if (!isLate) setItems(copies ? structuredClone(next) : next);
        }}
      />
    ),
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  flush();
  const item = (value: string) => host.querySelector<HTMLElement>(`[data-item="${value}"]`)!;
  const outline = () =>
    [...host.querySelectorAll<HTMLElement>("[data-item]")]
      .map((element) => element.dataset["item"])
      .join(" ");
  return { item, outline, answers, set };
};

const press = (...keys: string[]) =>
  userEvent.keyboard(`{Alt>}${keys.map((key) => `{Arrow${key}}`).join("")}{/Alt}`);

test("a move builds on the one before it when the app stores moves late", async () => {
  const { item, outline, answers, set } = renderTree({ isLate: true });
  item("notes").focus();
  await press("Right", "Up");
  item("guide").focus();
  await press("Left");
  await expect.poll(() => answers).toHaveLength(3);
  expect(outline()).toBe("docs guide api src main notes");
  expect(answers.map(outlineOf)).toEqual([
    "docs(guide api) src(main notes)",
    "docs(guide api) src(notes main)",
    "docs(api) guide src(notes main)",
  ]);
  for (const answer of answers) set(answer);
  expect(outline()).toBe("docs api guide src notes main");
  await expect.poll(() => document.activeElement).toBe(item("guide"));
});

test("storing the items before a move undoes it for good", async () => {
  const { item, outline, set } = renderTree();
  item("notes").focus();
  await press("Right", "Up");
  await expect.poll(outline).toBe("docs guide api src notes main");
  set(files);
  expect(outline()).toBe("docs guide api src main notes");
  item("api").focus();
  await press("Up");
  await expect.poll(outline).toBe("docs api guide src main notes");
});

test("the focus follows an item that the app stores late, unless the person went on", async () => {
  const { item, outline, answers, set } = renderTree({ isLate: true });
  item("notes").focus();
  await press("Right");
  await expect.poll(() => answers).toHaveLength(1);
  set(answers.at(-1)!);
  await expect.poll(() => document.activeElement).toBe(item("notes"));
  item("api").focus();
  await press("Left");
  item("guide").focus();
  set(answers.at(-1)!);
  expect(outline()).toBe("docs guide api src main notes");
  expect(document.activeElement).toBe(item("guide"));
});

test("the focus stays where the person went when the app stores a move late", async () => {
  const { item, outline, answers, set } = renderTree({ isLate: true });
  const page = document.body.appendChild(document.createElement("div"));
  page.style.blockSize = "2rem";
  onTestFinished(() => page.remove());
  item("notes").focus();
  await press("Right");
  await expect.poll(() => answers).toHaveLength(1);
  await userEvent.click(page);
  expect(document.activeElement).toBe(document.body);
  set(answers.at(-1)!);
  expect(outline()).toBe("docs guide api src main notes");
  expect(document.activeElement).toBe(document.body);
});

test("Tab out of the tree keeps a move stored late from taking the focus back", async () => {
  const { item, answers, set } = renderTree({ isLate: true });
  item("notes").focus();
  await press("Right");
  await expect.poll(() => answers).toHaveLength(1);
  await userEvent.keyboard("{Tab}");
  (document.activeElement as HTMLElement).blur();
  set(answers.at(-1)!);
  expect(document.activeElement).toBe(document.body);
});

test("a move by the app takes no focus", () => {
  const { outline, set } = renderTree();
  const button = document.body.appendChild(document.createElement("button"));
  onTestFinished(() => button.remove());
  button.focus();
  set(files.toReversed());
  expect(outline()).toBe("notes src main docs guide api");
  expect(document.activeElement).toBe(button);
});

test("an item that the app lets into a leaf keeps the focus there", async () => {
  const { item, outline } = renderTree({ accepts: () => true, defaultExpanded: [] });
  item("notes").focus();
  await press("Right");
  await expect.poll(outline).toBe("docs src main notes");
  await press("Left", "Up", "Up", "Down");
  await expect.poll(outline).toBe("docs notes src main");
  await expect.poll(() => document.activeElement).toBe(item("notes"));
  item("src").focus();
  await press("Right");
  await expect.poll(outline).toBe("docs notes src main");
  await expect.poll(() => document.activeElement).toBe(item("src"));
  expect(item("src").getAttribute("aria-level")).toBe("2");
});

test("a move redraws only its branches when the app stores new objects", async () => {
  const { item, outline } = renderTree({ copies: true });
  const kept = ["docs", "guide", "api", "src", "main"].map(item);
  item("notes").focus();
  await press("Right");
  await expect.poll(() => item("notes").getAttribute("aria-level")).toBe("2");
  expect(outline()).toBe("docs guide api src main notes");
  expect(["docs", "guide", "api", "src", "main"].map(item)).toEqual(kept);
});
