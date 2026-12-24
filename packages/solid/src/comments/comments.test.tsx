import "@culmen/css/comments.css";
import { describeComments } from "@culmen/conformance/comments";
import { commentThreads } from "@culmen/conformance/samples/comments";
import { sharedAnnouncer } from "@culmen/core";
import type {
  ChangeDetails,
  CommentPlaces,
  CommentThread,
  NewCommentThread,
  ThreadComment,
} from "@culmen/core";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { Comments, type CommentsProps } from "./comments.tsx";

describeComments((props, container) => {
  const dispose = render(
    () => (
      <Comments
        threads={commentThreads}
        defaultCurrent="late"
        mentions={[{ value: "agent", label: "Agent" }]}
        onAdd={() => {}}
        onEdit={() => {}}
        onDelete={() => {}}
        onReact={() => {}}
        onResolve={() => {}}
        onReopen={() => {}}
        {...props}
        children={undefined}
      />
    ),
    container,
  );
  flush();
  return dispose;
});

const said = (id: string, rest: Partial<ThreadComment> = {}): ThreadComment => ({
  id,
  author: "Maya",
  body: `Comment ${id}`,
  ...rest,
});

const thread = (
  id: string,
  comments: ThreadComment[] = [said(id)],
  rest: Partial<CommentThread> = {},
): CommentThread => ({ id, about: `Thing ${id}`, comments, ...rest });

const partsOf = (name: string) => [
  ...document.querySelectorAll<HTMLElement>(`.culmen-comments__${name}`),
];

const field = () => document.querySelector<HTMLElement>("main [role=textbox]");

const settled = () => new Promise((resolve) => setTimeout(resolve, 20));

const order = () => partsOf("about").map((about) => about.textContent);

let dispose = () => {};

const mount = (
  props: Partial<CommentsProps> = {},
  given: CommentThread[] = [thread("a"), thread("b"), thread("c")],
) => {
  const [threads, setThreads] = createSignal<readonly CommentThread[]>(given);
  const [fresh, setFresh] = createSignal<NewCommentThread | null>(null);
  const onAdd =
    vi.fn<
      (comment: { threadId: string; body: string }, details: ChangeDetails) => void | Promise<void>
    >();
  const onDiscard = vi.fn<(threadId: string) => void>(() => setFresh(null));
  dispose = render(
    () => (
      <Comments
        threads={threads()}
        newThread={fresh()}
        defaultCurrent="a"
        onAdd={onAdd}
        onDiscard={onDiscard}
        onResolve={() => {}}
        {...props}
      />
    ),
    document.querySelector("main")!,
  );
  flush();
  return {
    onAdd,
    onDiscard,
    show: async (...next: CommentThread[]) => {
      setThreads(next);
      flush();
      await settled();
    },
    start: async (next: NewCommentThread) => {
      setFresh(next);
      flush();
      await settled();
    },
  };
};

describe("Comments while data changes", () => {
  beforeEach(() => {
    document.body.classList.add("culmen");
    document.body.innerHTML = "<main></main><button id='outside'>Outside</button>";
  });

  afterEach(() => {
    dispose();
    Reflect.deleteProperty(document, Symbol.for("@culmen/core/announcer"));
    document.body.replaceChildren();
  });

  test("keeps what is being written when comments arrive", async () => {
    const { show } = mount();
    const before = field()!;
    before.focus();
    await userEvent.keyboard("Half a tho");
    await show(thread("z"), thread("a", [said("a"), said("a2")]));
    expect(field()).toBe(before);
    expect(document.activeElement).toBe(before);
    expect(before.textContent).toBe("Half a tho");
  });

  test("sends a reply once, and clears it when it lands", async () => {
    const { onAdd, show } = mount();
    field()!.focus();
    await userEvent.keyboard("Yes{Enter}{Enter}");
    expect(onAdd).toHaveBeenCalledOnce();
    expect(field()!.textContent).toBe("Yes");
    expect(partsOf("field")[0]!.textContent).toContain("Saving");
    await show(thread("a", [said("a"), said("new", { body: "Yes", mine: true })]));
    expect(field()!.textContent).toBe("");
    expect(document.activeElement).toBe(field());
  });

  test("gives the text back when a reply could not be saved", async () => {
    const { show } = mount();
    field()!.focus();
    await userEvent.keyboard("Yes{Enter}");
    await show(thread("a", [said("a"), said("new", { body: "Yes", mine: true, saving: true })]));
    expect(field()!.textContent).toBe("");
    await show(thread("a"));
    expect(field()!.textContent).toBe("Yes");
    expect(partsOf("problem")[0]!.textContent).toContain("Not saved");
  });

  test("lets the app change the text of a reply", async () => {
    const { show } = mount();
    field()!.focus();
    await userEvent.keyboard("Yes -- now{Enter}");
    await show(thread("a", [said("a"), said("new", { body: "Yes \u2013 now", mine: true })]));
    expect(field()!.textContent).toBe("");
    expect(partsOf("saving")).toEqual([]);
  });

  test("gives the text back, and says so, when the app fails without showing it", async () => {
    const { onAdd } = mount();
    onAdd.mockRejectedValueOnce(new Error("Offline"));
    field()!.focus();
    await userEvent.keyboard("Yes{Enter}");
    await settled();
    flush();
    expect(field()!.textContent).toBe("Yes");
    expect(partsOf("problem")[0]!.textContent).toContain("Not saved");
    expect(partsOf("saving")).toEqual([]);
    await expect.poll(() => sharedAnnouncer().history().at(-1)?.text).toContain("Not saved");
    await userEvent.keyboard("{Enter}");
    expect(onAdd).toHaveBeenCalledTimes(2);
  });

  test("says nothing of a reply that fails after the comments are gone", async () => {
    const { onAdd } = mount();
    const { promise, reject } = Promise.withResolvers<void>();
    onAdd.mockReturnValueOnce(promise);
    field()!.focus();
    await userEvent.keyboard("Yes{Enter}");
    const before = sharedAnnouncer().history().length;
    dispose();
    reject(new Error("Offline"));
    await settled();
    expect(sharedAnnouncer().history()).toHaveLength(before);
  });

  test("follows things that change places, and keeps what is being written", async () => {
    const tops: Record<string, number> = { a: 0, b: 300, c: 600 };
    const reports: (() => void)[] = [];
    const move = (next: Record<string, number>) => {
      Object.assign(tops, next);
      for (const report of reports) report();
    };
    const places: CommentPlaces = {
      boxOf: (id) => ({ left: -20, right: -10, top: tops[id]!, bottom: tops[id]! + 10 }),
      watch: (report) => {
        reports.push(report);
        return () => {};
      },
      startOf: () => 0,
    };
    mount({ places });
    await expect.poll(() => partsOf("list")[0]!.hasAttribute("data-beside")).toBe(true);
    const writing = field()!;
    writing.focus();
    await userEvent.keyboard("Half tho{ArrowLeft}{ArrowLeft}");
    move({ a: 900 });
    await expect.poll(order).toEqual(["Thing b", "Thing c", "Thing a"]);
    await settled();
    expect(document.activeElement).toBe(writing);
    await userEvent.keyboard("X");
    expect(writing.textContent).toBe("Half tXho");
    move({ a: 0 });
    await expect.poll(order).toEqual(["Thing a", "Thing b", "Thing c"]);
    await settled();
    expect(document.activeElement).toBe(writing);
    await userEvent.keyboard("Y");
    expect(writing.textContent).toBe("Half tXYho");
    await expect.poll(() => Math.round(partsOf("item")[1]!.getBoundingClientRect().top)).toBe(300);
  });

  test("keeps the text when a reply is refused", async () => {
    const { onAdd } = mount();
    onAdd.mockImplementation((_, details) => details.cancel());
    field()!.focus();
    await userEvent.keyboard("No{Enter}");
    flush();
    expect(field()!.textContent).toBe("No");
    expect(partsOf("saving")).toEqual([]);
  });

  test("keeps a draft for each thread", async () => {
    mount();
    field()!.focus();
    await userEvent.keyboard("For a");
    await userEvent.click(partsOf("about")[1]!);
    expect(field()!.textContent).toBe("");
    await userEvent.click(partsOf("about")[0]!);
    expect(field()!.textContent).toBe("For a");
  });

  test("starts a thread in a field that takes focus, and shows it once it is added", async () => {
    const { onAdd, start, show } = mount();
    await start({ id: "new", about: "The total" });
    expect(partsOf("item")).toHaveLength(4);
    expect(partsOf("item")[3]!.contains(document.activeElement)).toBe(true);
    expect(partsOf("about")[3]!.textContent).toBe("The total");
    await userEvent.keyboard("Why?{Enter}");
    expect(onAdd.mock.calls[0]![0]).toEqual({ threadId: "new", body: "Why?" });
    await show(thread("a"), thread("new", [said("n", { body: "Why?", mine: true })]));
    expect(partsOf("about").map((about) => about.getAttribute("aria-expanded"))).toEqual([
      "false",
      "true",
    ]);
    expect(partsOf("item")[1]!.contains(document.activeElement)).toBe(true);
  });

  test("clears a new thread that mentions someone once it is added", async () => {
    const { start, show } = mount({ mentions: [{ value: "ben", label: "Ben" }] });
    await start({ id: "new" });
    await userEvent.keyboard("Ask @be");
    await expect.poll(() => document.querySelector("[role=option]")).not.toBeNull();
    await userEvent.keyboard("{Enter}now{Enter}");
    await show(thread("new", [said("n", { body: "Ask [@Ben](mention:ben) now", mine: true })]));
    expect(field()!.textContent).toBe("");
  });

  test("scrolls to a new thread below the screen it is about", async () => {
    const { start } = mount();
    document.querySelector("main")!.style.paddingBlockStart = "200vh";
    window.scrollTo(0, 0);
    await start({ id: "new" });
    await expect
      .poll(() => Math.floor(partsOf("item")[3]!.getBoundingClientRect().bottom))
      .toBeLessThan(window.innerHeight + 1);
  });

  test("shows who is typing only while someone is", async () => {
    const { show } = mount({}, [thread("a", undefined, { typing: ["Ben"] })]);
    expect(document.querySelector(".culmen-typing-indicator")).not.toBeNull();
    await show(thread("a", undefined, { typing: [] }));
    expect(document.querySelector(".culmen-typing-indicator")).toBeNull();
  });

  test("discards a new thread with Escape only while it is empty", async () => {
    const { onDiscard, start } = mount();
    await start({ id: "new" });
    await userEvent.keyboard("x{Escape}");
    expect(onDiscard).not.toHaveBeenCalled();
    await userEvent.keyboard("{Backspace}{Escape}");
    expect(onDiscard.mock.calls[0]![0]).toBe("new");
  });

  test("moves focus to the next thread when one goes, and never takes it from elsewhere", async () => {
    const { show } = mount();
    partsOf("settle")[1]!.focus();
    await show(thread("a"), thread("b", undefined, { resolved: true }), thread("c"));
    expect(document.activeElement).toBe(partsOf("about")[1]);
    expect(partsOf("about")[1]!.textContent).toBe("Thing c");
    await show();
    expect(document.activeElement).toBe(partsOf("list")[0]);
    await show(thread("d"));
    document.getElementById("outside")!.focus();
    await show();
    expect(document.activeElement).toBe(document.getElementById("outside"));
  });

  test("shows what the app adds under a comment of the current thread only", () => {
    mount({ children: (comment, about) => <em>{`${about().id}/${comment().id}`}</em> });
    expect([...document.querySelectorAll("em")].map((em) => em.textContent)).toEqual(["a/a"]);
  });

  test("offers only what the app handles", () => {
    dispose = render(
      () => <Comments threads={[thread("a", [said("a", { mine: true })])]} defaultCurrent="a" />,
      document.querySelector("main")!,
    );
    flush();
    expect(document.querySelectorAll("main button")).toHaveLength(1);
    expect(field()).toBeNull();
  });
});
