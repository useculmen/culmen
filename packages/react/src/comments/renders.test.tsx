import "@culmen/css/comments.css";
import type { CommentPlaces, CommentThread, ThreadComment } from "@culmen/core";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { Button } from "../button/button.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { Markdown } from "../markdown/markdown.tsx";
import { ActionMenu } from "../menu/action-menu.tsx";
import { PromptEditor } from "../prompt-editor/prompt-editor.tsx";
import { Reactions } from "../reactions/reactions.tsx";
import { SegmentedControl } from "../segmented-control/segmented-control.tsx";
import { mount, mountWith } from "../story-support/mount.tsx";
import { Card } from "./card.tsx";
import { CommentField } from "./comment-field.tsx";
import { CommentItem } from "./comment.tsx";
import { Comments } from "./comments.tsx";
import { Thread } from "./thread.tsx";
import type { CommentsProps } from "./types.ts";

vi.mock("../button/button.tsx", { spy: true });
vi.mock("../icon-button/icon-button.tsx", { spy: true });
vi.mock("../markdown/markdown.tsx", { spy: true });
vi.mock("../menu/action-menu.tsx", { spy: true });
vi.mock("../prompt-editor/prompt-editor.tsx", { spy: true });
vi.mock("../reactions/reactions.tsx", { spy: true });
vi.mock("../segmented-control/segmented-control.tsx", { spy: true });
vi.mock("./card.tsx", { spy: true });
vi.mock("./comment-field.tsx", { spy: true });
vi.mock("./comment.tsx", { spy: true });
vi.mock("./comments.tsx", { spy: true });
vi.mock("./thread.tsx", { spy: true });

const parts = {
  Comments,
  Card,
  Thread,
  CommentItem,
  CommentField,
  PromptEditor,
  Markdown,
  Reactions,
  ActionMenu,
  Button,
  IconButton,
  SegmentedControl,
};

const quiet = Object.fromEntries(Object.keys(parts).map((name) => [name, 0]));

const forget = () => {
  for (const part of Object.values(parts)) vi.mocked(part).mockClear();
};

const rendered = () =>
  Object.fromEntries(
    Object.entries(parts).map(([name, part]) => [name, vi.mocked(part).mock.calls.length]),
  );

const said = (id: string, rest: Partial<ThreadComment> = {}): ThreadComment => ({
  id,
  author: "Maya",
  body: `Comment **${id}** for [@Ben](mention:ben)`,
  reactions: [{ emoji: "👍", by: ["Ben"] }],
  ...rest,
});

const threads = (count = 20): CommentThread[] =>
  Array.from({ length: count }, (_, index) => ({
    id: `t${index}`,
    about: `Thing ${index}`,
    comments: [said(`${index}-0`), said(`${index}-1`, { mine: true }), said(`${index}-2`)],
  }));

const inlineProps = () =>
  ({
    mentions: [{ value: "ben", label: "Ben" }],
    mention: ({ label }) => <b>{label}</b>,
    onAdd: () => {},
    onDiscard: () => {},
    onEdit: () => {},
    onDelete: () => {},
    onReact: () => {},
    onResolve: () => {},
    onReopen: () => {},
    onCurrentChange: () => {},
  }) satisfies Partial<CommentsProps>;

const field = () => document.querySelector<HTMLElement>("main [role=textbox]")!;

const settled = () => new Promise((resolve) => setTimeout(resolve, 100));

const main = () => document.querySelector("main")!;

const item = () => document.querySelectorAll<HTMLElement>(".culmen-comments__item")[1]!;

let dispose = () => {};

describe("Comments renders", () => {
  beforeEach(() => {
    document.body.classList.add("culmen");
    document.body.innerHTML = "<main></main>";
  });

  afterEach(() => {
    dispose();
    document.body.replaceChildren();
  });

  test("typing a reply renders its text field alone", async () => {
    dispose = mount(
      <Comments threads={threads()} defaultCurrent="t3" {...inlineProps()} />,
      main(),
    );
    await userEvent.click(field());
    await settled();
    forget();
    await userEvent.keyboard("F");
    expect(rendered()).toEqual({ ...quiet, PromptEditor: 1, IconButton: 1, Button: 1 });
    forget();
    await userEvent.keyboard("ix the retry in it.");
    expect(field().textContent).toBe("Fix the retry in it.");
    expect(rendered()).toEqual({ ...quiet, PromptEditor: 19 });
  });

  test("typing in a new thread and in an edited comment renders the field alone", async () => {
    dispose = mount(
      <Comments threads={threads()} newThread={{ id: "new" }} {...inlineProps()} />,
      main(),
    );
    await expect.poll(() => document.activeElement).toBe(field());
    await userEvent.keyboard("a");
    await settled();
    forget();
    await userEvent.keyboard("bcde");
    expect(rendered()).toEqual({ ...quiet, PromptEditor: 4 });
    dispose();
    dispose = mount(
      <Comments threads={threads()} defaultCurrent="t0" {...inlineProps()} />,
      main(),
    );
    await userEvent.click(document.querySelector(".culmen-comments__menu")!);
    await expect.poll(() => document.querySelector("[role=menuitem]")).not.toBeNull();
    await userEvent.click(document.querySelector("[role=menuitem]")!);
    await expect.poll(() => document.activeElement?.closest(".culmen-comments__edit")).toBeTruthy();
    await settled();
    forget();
    await userEvent.keyboard("bcde");
    expect(rendered()).toEqual({ ...quiet, PromptEditor: 4 });
  });

  test("equal data as new objects renders no thread and no comment", async () => {
    const Extra = vi.fn(({ about }: { about: string }) => <em>{about}</em>);
    const given = threads();
    const changing = mountWith(
      given,
      (items) => (
        <Comments threads={items} defaultCurrent="t3" {...inlineProps()}>
          {(comment, thread) => <Extra about={`${thread.id}/${comment.id}`} />}
        </Comments>
      ),
      main(),
    );
    ({ dispose } = changing);
    await settled();
    forget();
    changing.set(structuredClone(given));
    expect(rendered()).toEqual({ ...quiet, Comments: 1 });
    expect(document.querySelectorAll("em")).toHaveLength(3);
    forget();
    const grown = [
      ...given.slice(0, 3),
      { ...given[3]!, comments: [...given[3]!.comments, said("new")] },
      ...given.slice(4),
    ];
    changing.set(grown);
    expect(rendered()).toMatchObject({ Comments: 1, Card: 1, Thread: 1, CommentItem: 1 });
    expect(document.querySelectorAll("em")).toHaveLength(4);
    await settled();
    forget();
    changing.set(
      grown.map((thread) => (thread.id === "t7" ? { ...thread, unread: true } : thread)),
    );
    expect(rendered()).toMatchObject({ Card: 1, Thread: 1, CommentItem: 0, Markdown: 0 });
  });

  test("opening another thread renders the two threads that change", async () => {
    dispose = mount(
      <Comments threads={threads()} defaultCurrent="t3" {...inlineProps()} />,
      main(),
    );
    await settled();
    forget();
    document.querySelectorAll<HTMLElement>(".culmen-comments__about")[4]!.click();
    await expect
      .poll(() => document.querySelectorAll(".culmen-comments__about")[4]!.ariaExpanded)
      .toBe("true");
    expect(rendered()).toMatchObject({ Comments: 1, Card: 2, Thread: 2, CommentItem: 4 });
  });

  test("moving and scrolling the things renders only when the order changes", async () => {
    const given = threads(4);
    let shift = 0;
    let first = 0;
    const reports = new Set<() => void>();
    const move = async (change: () => void) => {
      change();
      for (const report of reports) report();
      await settled();
    };
    const places: CommentPlaces = {
      boxOf: (id) => {
        const index = Number(id.slice(1));
        const top = (index === 0 ? first : index * 300) - shift;
        return { left: -20, right: -10, top, bottom: top + 10 };
      },
      watch: (report) => {
        reports.add(report);
        return () => reports.delete(report);
      },
      startOf: () => 0,
    };
    dispose = mount(
      <Comments threads={given} places={places} defaultCurrent="t0" {...inlineProps()} />,
      main(),
    );
    await settled();
    const before = item().style.insetBlockStart;
    forget();
    for (let step = 1; step <= 5; step += 1)
      await move(() => {
        shift = -step * 40;
      });
    expect(item().style.insetBlockStart).not.toBe(before);
    expect(rendered()).toEqual(quiet);
    await move(() => {
      first = 1000;
    });
    expect(rendered()).toEqual({ ...quiet, Comments: 1 });
    expect(item().textContent).toContain("Thing 2");
  });
});
