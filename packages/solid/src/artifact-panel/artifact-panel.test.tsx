import "@culmen/css/artifact-panel.css";
import {
  artifactActionsFixture,
  artifactContentFixture,
  artifactFixture,
  describeArtifactPanel,
} from "@culmen/conformance/artifact-panel";
import type { ArtifactRow, ArtifactShown, ArtifactStatus, ChangeDetails } from "@culmen/core";
import { render } from "@solidjs/web";
import { createSignal, flush, onSettled, Show } from "solid-js";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, userEvent } from "vitest/browser";
import { ArtifactPanel, type ArtifactPanelProps } from "./artifact-panel.tsx";

describeArtifactPanel((props, container) => {
  const dispose = render(
    () => (
      <ArtifactPanel
        items={artifactFixture}
        defaultVersion={2}
        actions={artifactActionsFixture}
        {...props}
      >
        {artifactContentFixture}
      </ArtifactPanel>
    ),
    container,
  );
  flush();
  return dispose;
});

const row = (
  id: string,
  count: number,
  rest: Partial<ArtifactRow> = {},
  status?: ArtifactStatus,
): ArtifactRow => ({
  id,
  title: `Artifact ${id}`,
  kind: "document",
  versions: Array.from({ length: count }, (_, index) => ({
    version: index + 1,
    ...(status && index === count - 1 ? { status } : {}),
  })),
  ...rest,
});

let dispose = () => {};

const part = (name: string) =>
  document.querySelector<HTMLElement>(`.culmen-artifact-panel__${name}`)!;
const shown = () => part("content").textContent;
const said = () => document.querySelector("[aria-live]")!.textContent;
const settle = () =>
  new Promise<void>((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
  );

const scrollTo = async (top: number) => {
  part("viewport").scrollTop = top;
  await settle();
};

const pick = async (name: string, text: string) => {
  await commands.movePointerAway();
  await userEvent.click(part(name));
  const option = () =>
    [...document.querySelectorAll<HTMLElement>('[role^="menuitem"]')].find((entry) =>
      entry.textContent.startsWith(text),
    );
  await expect.poll(option, { timeout: 10_000 }).toBeDefined();
  await userEvent.click(option()!);
  await expect.poll(() => document.querySelector('[role="menu"]')).toBeNull();
};

const views = [
  { value: "preview", label: "Preview" },
  { value: "code", label: "Code" },
];

const Late = () => {
  const [height, setHeight] = createSignal("1rem");
  onSettled(() => {
    const timer = setTimeout(() => setHeight("60rem"), 100);
    return () => clearTimeout(timer);
  });
  return <div class="late" style={{ "block-size": height() }} />;
};

const mount = (first: readonly ArtifactRow[], props: Partial<ArtifactPanelProps> = {}) => {
  const [items, setItems] = createSignal(first);
  const calls = {
    onValueChange: vi.fn<(value: string | null, details: ChangeDetails) => void>(),
    onVersionChange: vi.fn<(version: number | null, details: ChangeDetails) => void>(),
    onOpenChange: vi.fn<(open: boolean, details: ChangeDetails) => void>(),
  };
  dispose = render(
    () => (
      <main>
        <button id="outside">Outside</button>
        <div style={{ "block-size": "15rem", "inline-size": "36rem" }}>
          <ArtifactPanel items={items()} {...calls} {...props}>
            {props.children ??
              ((now: ArtifactShown) => (
                <div style={{ "block-size": "60rem" }}>
                  {`${now.id}${now.version ?? "-"}${now.view ?? ""}`}
                  <button class="inner">Inner</button>
                </div>
              ))}
          </ArtifactPanel>
        </div>
      </main>
    ),
    document.body,
  );
  flush();
  return {
    ...calls,
    show: async (...next: ArtifactRow[]) => {
      setItems(next);
      flush();
      await settle();
    },
  };
};

afterEach(() => {
  dispose();
  document.body.replaceChildren();
});

describe("ArtifactPanel when a new version arrives", () => {
  test("follows content that changes by itself, without a warning", () => {
    const warn = vi.spyOn(console, "warn");
    const [isDone, setIsDone] = createSignal(false);
    dispose = render(
      () => (
        <ArtifactPanel items={[row("a", 1)]}>
          <Show when={isDone()} fallback="First">
            Second
          </Show>
        </ArtifactPanel>
      ),
      document.body,
    );
    flush();
    expect(shown()).toBe("First");
    setIsDone(true);
    flush();
    expect(shown()).toBe("Second");
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  test("follows from the newest version and says so once", async () => {
    const { onVersionChange, show } = mount([row("a", 1)]);
    expect(said()).toBe("");
    await show(row("a", 2));
    expect(shown()).toContain("a2");
    expect(said()).toBe("Version 2 of Artifact a is ready");
    expect(onVersionChange).toHaveBeenCalledExactlyOnceWith(
      2,
      expect.objectContaining({ reason: "version-added", source: "programmatic" }),
    );
  });

  test("stays with a person who has scrolled down, at the same place, with a notice", async () => {
    const { onVersionChange, show } = mount([row("a", 1)]);
    await scrollTo(200);
    const content = part("content").firstElementChild!;
    const before = content.getBoundingClientRect().top;
    await show(row("a", 2));
    expect(shown()).toContain("a1");
    expect(content.isConnected).toBe(true);
    expect(content.getBoundingClientRect().top).toBe(before);
    expect(part("older").textContent).toContain("Version 2 is the newest");
    expect(onVersionChange).not.toHaveBeenCalled();
    await userEvent.click(part("show-newest"));
    await expect.poll(shown).toContain("a2");
    expect(part("viewport").scrollTop).toBe(0);
  });

  test("stays on an older version that the person chose", async () => {
    const { show } = mount([row("a", 2)], { defaultVersion: 1 });
    await show(row("a", 3));
    expect(shown()).toContain("a1");
    expect(part("older").textContent).toContain("Version 3 is the newest");
  });

  test("stays while focus or a selection is in the content", async () => {
    const { show } = mount([row("a", 1)]);
    const inner = document.querySelector<HTMLElement>(".inner")!;
    inner.focus();
    await show(row("a", 2));
    expect(document.activeElement).toBe(inner);
    dispose();
    const next = mount([row("a", 1)]);
    document.getSelection()!.selectAllChildren(part("content"));
    await next.show(row("a", 2));
    expect(shown()).toContain("a1");
    document.getSelection()!.removeAllRanges();
  });

  test("stays when the app refuses, and asks once", async () => {
    const seen = vi.fn();
    const { show } = mount([row("a", 1)], {
      onVersionChange: (version, details) => {
        seen(version);
        details.cancel();
      },
    });
    await show(row("a", 2));
    await show(row("a", 2, { title: "Renamed" }));
    expect(shown()).toContain("a1");
    expect(seen).toHaveBeenCalledExactlyOnceWith(2);
  });

  test("says nothing while the agent writes, then says how it ended", async () => {
    const { show } = mount([row("a", 1)]);
    await show(row("a", 2, {}, "writing"));
    expect(shown()).toContain("a2");
    expect(said()).toBe("");
    expect(part("status").textContent).toBe("Writing");
    expect(part("viewport").getAttribute("aria-busy")).toBe("true");
    await show(row("a", 2, {}, "failed"));
    expect(said()).toBe("Version 2 of Artifact a could not be finished");
    expect(part("problem").textContent).toBe("The agent could not finish this version.");
    expect(part("viewport").hasAttribute("aria-busy")).toBe(false);
  });

  test("keeps the content in place while it streams", async () => {
    const [text, setText] = createSignal("One");
    const { show } = mount([row("a", 1, {}, "writing")], {
      children: () => <p>{text()}</p>,
    });
    const paragraph = part("content").querySelector("p");
    setText("One two");
    await show(row("a", 1, {}, "writing"));
    expect(part("content").querySelector("p")).toBe(paragraph);
    expect(shown()).toBe("One two");
  });
});

describe("ArtifactPanel with several artifacts", () => {
  test("announces a new one without opening it or taking focus", async () => {
    const { onValueChange, show } = mount([row("a", 1)]);
    const outside = document.getElementById("outside")!;
    outside.focus();
    await show(row("a", 1), row("b", 1));
    expect(shown()).toContain("a1");
    expect(said()).toBe("Artifact b is ready");
    expect(document.activeElement).toBe(outside);
    expect(onValueChange).not.toHaveBeenCalled();
    await show(row("a", 2), row("b", 2));
    expect(said()).toBe("2 artifacts have a new version");
  });

  test("returns to the version and the scroll place a person left", async () => {
    mount([row("a", 2, { views }), row("b", 1)]);
    await scrollTo(120);
    await pick("switch", "Artifact b");
    expect(shown()).toContain("b1");
    expect(part("viewport").scrollTop).toBe(0);
    await scrollTo(40);
    await pick("switch", "Artifact a");
    expect(shown()).toContain("a2preview");
    expect(part("viewport").scrollTop).toBe(120);
    await pick("version", "Version 1");
    expect(part("viewport").scrollTop).toBe(0);
    await pick("switch", "Artifact b");
    expect(part("viewport").scrollTop).toBe(40);
    await pick("switch", "Artifact a");
    expect(shown()).toContain("a1preview");
    await pick("version", "Version 2");
    expect(part("viewport").scrollTop).toBe(120);
  });

  test("restores the place once content that loads late is tall enough", async () => {
    mount([row("a", 2)], { children: () => <Late /> });
    const viewport = part("viewport");
    await expect.poll(() => viewport.scrollHeight).toBeGreaterThan(500);
    await scrollTo(150);
    await userEvent.click(part("step"));
    await expect.poll(() => part("version").textContent).toBe("Version 1");
    expect(viewport.scrollTop).toBe(0);
    await userEvent.click(part("show-newest"));
    await expect.poll(() => viewport.scrollTop).toBe(150);
  });

  test("opens at the newest version when the person left at the newest one", async () => {
    const { show } = mount([row("a", 1), row("b", 1)]);
    await pick("switch", "Artifact b");
    await show(row("a", 2), row("b", 1));
    await pick("switch", "Artifact a");
    expect(shown()).toContain("a2");
  });

  test("stays at the place a person left when a version arrives meanwhile", async () => {
    const { show } = mount([row("a", 1), row("b", 1)]);
    await scrollTo(120);
    await pick("switch", "Artifact b");
    await show(row("a", 2), row("b", 1));
    await pick("switch", "Artifact a");
    expect(shown()).toContain("a1");
    expect(part("viewport").scrollTop).toBe(120);
    expect(part("older")).not.toBeNull();
  });

  test("shows the next artifact when the open one leaves, and says why", async () => {
    const { onValueChange, show } = mount([row("a", 1), row("b", 1), row("c", 1)], {
      defaultValue: "b",
      empty: "All closed",
    });
    await show(row("a", 1), row("c", 1));
    expect(shown()).toContain("c1");
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(
      "c",
      expect.objectContaining({ reason: "item-removed" }),
    );
    await show();
    expect(onValueChange).toHaveBeenLastCalledWith(null, expect.anything());
    expect(part("empty").textContent).toBe("All closed");
  });

  test("keeps controlled artifact and version in step", async () => {
    const [value, setValue] = createSignal<string | null>("a");
    const [version, setVersion] = createSignal<number | null>(1);
    const onVersionChange = vi.fn((next: number | null) => setVersion(next));
    mount([row("a", 2), row("b", 3)], {
      get value() {
        return value();
      },
      get version() {
        return version();
      },
      onValueChange: setValue,
      onVersionChange,
    });
    await pick("switch", "Artifact b");
    expect(shown()).toContain("b3");
    expect(onVersionChange).toHaveBeenLastCalledWith(
      3,
      expect.objectContaining({ reason: "artifact-change" }),
    );
    await pick("switch", "Artifact a");
    expect(shown()).toContain("a1");
  });

  test("does not move when the app keeps its own value", async () => {
    mount([row("a", 1), row("b", 1)], { value: "a", version: 1 });
    await pick("switch", "Artifact b");
    expect(shown()).toContain("a1");
  });

  test("shows a kind of its own word and hides controls that have no use", () => {
    mount([{ id: "a", title: "A", kind: "Spreadsheet", versions: [] }]);
    expect(part("kind").textContent).toBe("Spreadsheet");
    for (const name of ["switch", "actions", "versions", "version", "views", "older"])
      expect(part(name)).toBeNull();
    expect(part("viewport").getAttribute("role")).toBe("group");
    expect(shown()).toContain("a-");
  });
});

describe("ArtifactPanel focus", () => {
  test("returns to where it came from when the panel closes, also after a list was used", async () => {
    mount([row("a", 1), row("b", 1)]);
    const outside = document.getElementById("outside")!;
    outside.focus();
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(part("switch"));
    await pick("switch", "Artifact b");
    await expect.poll(() => document.activeElement).toBe(part("switch"));
    await userEvent.keyboard("{Tab}{Enter}");
    await expect.poll(() => document.activeElement).toBe(outside);
    expect(part("viewport")).toBeNull();
  });

  test("returns when the app takes the panel away itself", async () => {
    const [open, setOpen] = createSignal(true);
    dispose = render(
      () => (
        <main>
          <button id="outside">Outside</button>
          <Show when={open()}>
            <ArtifactPanel items={[row("a", 1)]} onOpenChange={setOpen}>
              Text
            </ArtifactPanel>
          </Show>
        </main>
      ),
      document.body,
    );
    flush();
    document.getElementById("outside")!.focus();
    await userEvent.keyboard("{Tab}{Enter}");
    await expect.poll(() => document.activeElement?.id).toBe("outside");
  });

  test("goes to the nearest control before the panel when the last one left with it", async () => {
    const [open, setOpen] = createSignal(true);
    dispose = render(
      () => (
        <main>
          <button id="outside">Outside</button>
          <button>Hidden</button>
          <Show when={open()}>
            <button id="handle">Resize</button>
            <ArtifactPanel items={[row("a", 1)]} onOpenChange={setOpen}>
              Text
            </ArtifactPanel>
          </Show>
        </main>
      ),
      document.body,
    );
    flush();
    document.querySelectorAll("button")[1]!.style.display = "none";
    document.getElementById("handle")!.focus();
    await userEvent.keyboard("{Tab}{Enter}");
    await expect.poll(() => document.activeElement?.id).toBe("outside");
  });

  test("stays elsewhere when the panel closes on its own", async () => {
    const [open, setOpen] = createSignal(true);
    mount([row("a", 1)], {
      get open() {
        return open();
      },
    });
    const outside = document.getElementById("outside")!;
    part("close").focus();
    outside.focus();
    setOpen(false);
    flush();
    await settle();
    expect(document.activeElement).toBe(outside);
    outside.blur();
    setOpen(true);
    flush();
    expect(document.activeElement).toBe(document.body);
  });

  test("moves to the content when the focused control goes", async () => {
    const { show } = mount([row("a", 2), row("b", 1)]);
    part("switch").focus();
    await show(row("a", 2));
    expect(document.activeElement).toBe(part("viewport"));
  });
});

test("opens a list for a press that came before its code had loaded", async () => {
  mount([row("a", 3)]);
  part("version").click();
  expect(document.querySelector('[role="menu"]')).toBeNull();
  await expect
    .poll(() => document.querySelectorAll('[role="menuitemradio"]').length, { timeout: 10_000 })
    .toBe(3);
});

test("wraps the content in another component that scrolls with it", async () => {
  mount([row("a", 2)], {
    children: (now: ArtifactShown) => (
      <section class="notes" data-version={now.version ?? undefined}>
        <p style={{ "block-size": "60rem" }}>Text</p>
      </section>
    ),
  });
  await pick("version", "Version 1");
  expect(part("content").querySelector<HTMLElement>(".notes")!.dataset.version).toBe("1");
});
