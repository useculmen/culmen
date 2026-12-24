import "@culmen/css/artifact-panel.css";
import {
  artifactActionsFixture,
  artifactContentFixture,
  artifactFixture,
  describeArtifactPanel,
} from "@culmen/conformance/artifact-panel";
import type { ArtifactRow, ArtifactShown, ArtifactStatus, ChangeDetails } from "@culmen/core";
import { StrictMode, Suspense, use, useEffect, useState, type ReactNode } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, userEvent } from "vitest/browser";
import { mount as mountIn, mountWith } from "../story-support/mount.tsx";
import { ArtifactPanel } from "./artifact-panel.tsx";
import type { ArtifactPanelProps } from "./types.ts";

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

test("moves the focus into a list whose code loads after the key, in StrictMode", async () => {
  const dispose = mountIn(
    <StrictMode>
      <ArtifactPanel items={[row("a", 1), row("b", 1)]}>Text</ArtifactPanel>
    </StrictMode>,
    document.body,
  );
  document.querySelector<HTMLElement>(".culmen-artifact-panel__switch")!.focus();
  await userEvent.keyboard("{Enter}");
  await expect
    .poll(() => document.activeElement?.getAttribute("role"), { timeout: 10_000 })
    .toBe("menuitemradio");
  dispose();
  document.body.replaceChildren();
});

describeArtifactPanel(({ class: className, ...props }, container) =>
  mountIn(
    <ArtifactPanel
      items={artifactFixture}
      defaultVersion={2}
      actions={artifactActionsFixture}
      {...props}
      className={className}
    >
      {artifactContentFixture}
    </ArtifactPanel>,
    container,
  ),
);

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
  const [height, setHeight] = useState("1rem");
  useEffect(() => {
    const timer = setTimeout(() => setHeight("60rem"), 100);
    return () => clearTimeout(timer);
  }, []);
  return <div className="late" style={{ blockSize: height }} />;
};

const mount = (first: readonly ArtifactRow[], props: Partial<ArtifactPanelProps> = {}) => {
  let given = { items: first, props };
  const calls = {
    onValueChange: vi.fn<(value: string | null, details: ChangeDetails) => void>(),
    onVersionChange: vi.fn<(version: number | null, details: ChangeDetails) => void>(),
    onOpenChange: vi.fn<(open: boolean, details: ChangeDetails) => void>(),
  };
  const changing = mountWith(
    given,
    (now) => (
      <main>
        <button id="outside">Outside</button>
        <div style={{ blockSize: "15rem", inlineSize: "36rem" }}>
          <ArtifactPanel items={now.items} {...calls} {...now.props}>
            {now.props.children ??
              ((shownNow: ArtifactShown) => (
                <div style={{ blockSize: "60rem" }}>
                  {`${shownNow.id}${shownNow.version ?? "-"}${shownNow.view ?? ""}`}
                  <button className="inner">Inner</button>
                </div>
              ))}
          </ArtifactPanel>
        </div>
      </main>
    ),
    document.body,
  );
  dispose = changing.dispose;
  return {
    ...calls,
    show: async (...items: ArtifactRow[]) => {
      given = { ...given, items };
      changing.set(given);
      await settle();
    },
    give: (next: Partial<ArtifactPanelProps>) => {
      given = { ...given, props: { ...given.props, ...next } };
      changing.set(given);
    },
  };
};

afterEach(() => {
  dispose();
  document.body.replaceChildren();
});

describe("ArtifactPanel when a new version arrives", () => {
  test("follows content that changes by itself", () => {
    const { dispose: remove, set } = mountWith(
      "First",
      (text) => <ArtifactPanel items={[row("a", 1)]}>{text}</ArtifactPanel>,
      document.body,
    );
    dispose = remove;
    expect(shown()).toBe("First");
    set("Second");
    expect(shown()).toBe("Second");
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
    const { give } = mount([row("a", 1, {}, "writing")], { children: () => <p>One</p> });
    const paragraph = part("content").querySelector("p");
    give({ children: () => <p>One two</p> });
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
    const onVersionChange = vi.fn((version: number | null) => give({ version }));
    const { give } = mount([row("a", 2), row("b", 3)], {
      value: "a",
      version: 1,
      onValueChange: (value) => give({ value }),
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
    const changing = mountWith(
      true,
      (open) => (
        <main>
          <button id="outside">Outside</button>
          {open && (
            <>
              <ArtifactPanel items={[row("a", 1)]} onOpenChange={(next) => changing.set(next)}>
                Text
              </ArtifactPanel>
            </>
          )}
        </main>
      ),
      document.body,
    );
    dispose = changing.dispose;
    document.getElementById("outside")!.focus();
    await userEvent.keyboard("{Tab}{Enter}");
    await expect.poll(() => document.activeElement?.id).toBe("outside");
  });

  test("goes to the nearest control before the panel when the last one left with it", async () => {
    const changing = mountWith(
      true,
      (open) => (
        <main>
          <button id="outside">Outside</button>
          <button>Hidden</button>
          {open && (
            <>
              <button id="handle">Resize</button>
              <ArtifactPanel items={[row("a", 1)]} onOpenChange={(next) => changing.set(next)}>
                Text
              </ArtifactPanel>
            </>
          )}
        </main>
      ),
      document.body,
    );
    dispose = changing.dispose;
    document.querySelectorAll("button")[1]!.style.display = "none";
    document.getElementById("handle")!.focus();
    await userEvent.keyboard("{Tab}{Enter}");
    await expect.poll(() => document.activeElement?.id).toBe("outside");
  });

  test("returns to where it came from after the content has suspended", async () => {
    const loads = new Map([1, 2].map((version) => [version, Promise.withResolvers<void>()]));
    const Loaded = ({ version }: { version: number }): ReactNode => {
      use(loads.get(version)!.promise);
      return `Loaded ${version}`;
    };
    loads.get(1)!.resolve();
    dispose = mountIn(
      <main>
        <button id="outside">Outside</button>
        <button id="near">Near</button>
        <Suspense fallback="Loading">
          <ArtifactPanel items={[row("a", 2)]} defaultVersion={1}>
            {({ version }) => <Loaded version={version!} />}
          </ArtifactPanel>
        </Suspense>
      </main>,
      document.body,
    );
    await expect.poll(() => part("content")?.textContent).toBe("Loaded 1");
    document.getElementById("outside")!.focus();
    part("show-newest").focus();
    part("show-newest").click();
    await expect.poll(() => part("content").checkVisibility()).toBe(false);
    loads.get(2)!.resolve();
    await expect.poll(() => part("content").checkVisibility()).toBe(true);
    expect(shown()).toBe("Loaded 2");
    part("close").focus();
    part("close").click();
    await expect.poll(() => document.activeElement?.id).toBe("outside");
  });

  test("stays elsewhere when the panel closes on its own", async () => {
    const { give } = mount([row("a", 1)], { open: true });
    const outside = document.getElementById("outside")!;
    part("close").focus();
    outside.focus();
    give({ open: false });
    await settle();
    expect(document.activeElement).toBe(outside);
    outside.blur();
    give({ open: true });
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
      <section className="notes" data-version={now.version ?? undefined}>
        <p style={{ blockSize: "60rem" }}>Text</p>
      </section>
    ),
  });
  await pick("version", "Version 1");
  expect(part("content").querySelector<HTMLElement>(".notes")!.dataset.version).toBe("1");
});

test("draws the content once for each render of the page", () => {
  const children = vi.fn(() => "Text");
  const { dispose: stop, set } = mountWith(
    0,
    () => <ArtifactPanel items={[row("a", 2)]}>{children}</ArtifactPanel>,
    document.body,
  );
  children.mockClear();
  set(1);
  expect(children).toHaveBeenCalledOnce();
  stop();
});

const search = () => part("content").querySelector("input")!;

test("starts the content afresh for another version", async () => {
  mount([row("a", 2)], { children: () => <input aria-label="Search" /> });
  search().value = "Atlas";
  await pick("version", "Version 1");
  expect(search().value).toBe("");
});
