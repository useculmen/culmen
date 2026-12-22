import "@culmen/css/attention-inbox.css";
import { attentionFixture, describeAttentionInbox } from "@culmen/conformance/attention-inbox";
import type { AttentionRow, ChangeDetails } from "@culmen/core";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, describe, expect, test, vi } from "vitest";
import { AttentionInbox, type AttentionInboxProps } from "./attention-inbox.tsx";

describeAttentionInbox((props, container) => {
  const stop = render(
    () => <AttentionInbox items={attentionFixture} defaultValue="migration" {...props} />,
    container,
  );
  flush();
  return stop;
});

const row = (id: string, rest: Partial<AttentionRow> = {}): AttentionRow => ({
  id,
  title: `Request ${id}`,
  kind: "approval",
  ...rest,
});

const button = (id: string) =>
  [...document.querySelectorAll<HTMLButtonElement>(".culmen-attention-inbox__row")].find((entry) =>
    entry.textContent.includes(`Request ${id}`),
  );

let dispose = () => {};

const mount = (props: Partial<AttentionInboxProps> = {}, given = ["a", "b", "c"]) => {
  const [items, setItems] = createSignal(given.map((id) => row(id)));
  const onValueChange = vi.fn<(value: string | null, details: ChangeDetails) => void>();
  dispose = render(
    () => (
      <main>
        <button id="outside">Outside</button>
        <AttentionInbox items={items()} defaultValue="b" onValueChange={onValueChange} {...props} />
      </main>
    ),
    document.body,
  );
  flush();
  return {
    onValueChange,
    show: async (...next: (string | AttentionRow)[]) => {
      setItems(next.map((entry) => (typeof entry === "string" ? row(entry) : entry)));
      flush();
      await Promise.resolve();
    },
    open: () =>
      document
        .querySelector('[aria-current="true"] .culmen-attention-inbox__title')
        ?.textContent.replace("Request ", ""),
    said: () => document.querySelector("[aria-live]")!.textContent,
  };
};

describe("AttentionInbox while requests come and go", () => {
  afterEach(() => {
    dispose();
    document.body.replaceChildren();
  });

  test("opens the request that took the place of the open one, and says why", async () => {
    const { onValueChange, open, show } = mount();
    await show("a", "c");
    expect(open()).toBe("c");
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(
      "c",
      expect.objectContaining({ reason: "item-removed", source: "programmatic" }),
    );
    await show("a");
    expect(open()).toBe("a");
  });

  test("reports null and shows the empty text once no request is left", async () => {
    const { onValueChange, show } = mount({ empty: "All caught up" });
    await show();
    expect(onValueChange.mock.calls[0]![0]).toBeNull();
    expect(document.querySelector(".culmen-attention-inbox__empty")!.textContent).toBe(
      "All caught up",
    );
    await show("d");
    expect(onValueChange).toHaveBeenCalledOnce();
  });

  test("leaves the open request alone when another one goes, or when none is open", async () => {
    const { onValueChange, open, show } = mount();
    await show("b", "c");
    expect(open()).toBe("b");
    dispose();
    const closed = mount({ defaultValue: null });
    await closed.show("a");
    expect(closed.open()).toBeUndefined();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(closed.onValueChange).not.toHaveBeenCalled();
  });

  test("opens nothing when the app refuses, and asks only once", async () => {
    const seen = vi.fn();
    const { open, show } = mount({
      onValueChange: (value, details) => {
        seen(value);
        details.cancel();
      },
    });
    await show("a", "c");
    await show("a", "c", "d");
    expect(open()).toBeUndefined();
    expect(seen).toHaveBeenCalledExactlyOnceWith("c");
  });

  test("follows a controlled value, and stays quiet when the app moved on itself", async () => {
    const [value, setValue] = createSignal<string | null>("b");
    const onValueChange = vi.fn((next: string | null) => setValue(next));
    const { open, show } = mount({
      get value() {
        return value();
      },
      onValueChange,
    });
    await show("a", "c");
    flush();
    expect(open()).toBe("c");
    onValueChange.mockClear();
    setValue("a");
    await show("a");
    expect(open()).toBe("a");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  test("moves focus from the removed row to the one that opens", async () => {
    const { show } = mount();
    button("b")!.focus();
    flush();
    await show("a", "c");
    expect(document.activeElement).toBe(button("c"));
    expect(button("c")!.tabIndex).toBe(0);
  });

  test("moves focus to the row the app opens instead", async () => {
    const [value, setValue] = createSignal<string | null>("b");
    const { show } = mount({
      get value() {
        return value();
      },
      onValueChange: () => setValue("a"),
    });
    button("b")!.focus();
    flush();
    await show("a", "c");
    expect(document.activeElement).toBe(button("a"));
  });

  test("keeps focus in the list when a focused row that is not open goes", async () => {
    const { open, show } = mount();
    button("a")!.focus();
    flush();
    await show("b", "c");
    expect(document.activeElement).toBe(button("b"));
    expect(open()).toBe("b");
  });

  test("moves focus to the empty text when the focused row was the last one", async () => {
    const { show } = mount();
    button("b")!.focus();
    flush();
    await show();
    expect(document.activeElement).toBe(document.querySelector(".culmen-attention-inbox__empty"));
  });

  test("moves focus from the empty text to the request that arrives", async () => {
    const { show } = mount({}, ["b"]);
    button("b")!.focus();
    await show();
    await show("c", "d");
    expect(document.activeElement).toBe(button("c"));
    expect(document.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
  });

  test("leaves focus where the app puts it while the focused row goes", async () => {
    const { show } = mount();
    const outside = document.querySelector<HTMLElement>("#outside")!;
    button("b")!.focus();
    const gone = show("a", "c");
    outside.focus();
    await gone;
    expect(document.activeElement).toBe(outside);
  });

  test("never takes focus from elsewhere on the page", async () => {
    const { open, show } = mount();
    const outside = document.getElementById("outside")!;
    outside.focus();
    await show("a", "c");
    expect(open()).toBe("c");
    expect(document.activeElement).toBe(outside);
  });

  test("keeps the focused row when its data changes", async () => {
    const { show } = mount();
    const before = button("b")!;
    before.focus();
    await show("a", row("b", { note: "Expires in 1 min" }), "c");
    expect(document.activeElement).toBe(before);
    expect(before.textContent).toContain("Expires in 1 min");
  });

  test("announces only what arrived, and not what was there from the start", async () => {
    const { said, show } = mount();
    expect(said()).toBe("");
    await show("a", "b", "c", "d");
    expect(said()).toBe("New request: Request d");
    await show("a", "b", "c", "d", "e", "f");
    expect(said()).toBe("2 new requests");
    const first = document.querySelector("[aria-live]")!.firstElementChild;
    await show("a", "b", "c", "d", "e", "f", "g", "h");
    expect(said()).toBe("2 new requests");
    expect(document.querySelector("[aria-live]")!.firstElementChild).not.toBe(first);
    await show("a");
    expect(said()).toBe("");
  });
});
