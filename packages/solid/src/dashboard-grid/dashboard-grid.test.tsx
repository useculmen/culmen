import "@culmen/css/chart.css";
import "@culmen/css/dashboard-grid.css";
import { dashboardFixture, describeDashboardGrid } from "@culmen/conformance/dashboard-grid";
import { render, type JSX } from "@solidjs/web";
import { createMemo, createSignal, createStore, flush, Show, untrack } from "solid-js";
import { expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { Chart } from "../chart/chart.tsx";
import { DashboardGrid, type DashboardTile } from "./dashboard-grid.tsx";

describeDashboardGrid((props, container) => {
  const dispose = render(
    () => <DashboardGrid aria-label="Shop" defaultTiles={dashboardFixture} {...props} />,
    container,
  );
  flush();
  return dispose;
});

const renderGrid = (content: () => JSX.Element) => {
  const host = document.createElement("div");
  host.style.inlineSize = "944px";
  document.body.append(host);
  const dispose = render(content, host);
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  flush();
  const tile = (id: string) => host.querySelector<HTMLElement>(`[data-tile="${id}"]`)!;
  const menu = (id: string) => tile(id).querySelector<HTMLElement>(".culmen-dashboard-grid__menu")!;
  const order = () =>
    [...host.querySelectorAll<HTMLElement>("[data-tile]")].map((entry) => entry.dataset["tile"]);
  return { host, tile, menu, order };
};

const openMenu = () => document.querySelector('[role="menu"]');

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

const dragTile = async (tile: HTMLElement, by: number, part: "title" | "corner" = "title") => {
  const handle = tile.querySelector<HTMLElement>(`.culmen-dashboard-grid__${part}`)!;
  const { x, y } = handle.getBoundingClientRect();
  const point = (type: string, down: number, target: EventTarget = document) =>
    target.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        pointerId: 1,
        isPrimary: true,
        pointerType: "mouse",
        buttons: type === "pointerup" ? 0 : 1,
        clientX: x + 5,
        clientY: y + 5 + down,
      }),
    );
  point("pointerdown", 0, handle);
  point("pointermove", by / 2, handle);
  point("pointermove", by, handle);
  await nextFrame();
  await nextFrame();
  return point;
};

test("a second change keeps the first one when the app stores changes late", async () => {
  const [tiles, setTiles] = createSignal<readonly DashboardTile[]>(dashboardFixture);
  const answers: (() => void)[] = [];
  const { menu } = renderGrid(() => (
    <DashboardGrid tiles={tiles()} onTilesChange={(next) => answers.push(() => setTiles(next))} />
  ));
  menu("visitors").focus();
  await userEvent.keyboard("{Alt>}{Shift>}{ArrowDown}{ArrowDown}{/Shift}{/Alt}");
  menu("orders").focus();
  await userEvent.keyboard("{Delete}");
  expect(answers).toHaveLength(3);
  for (const answer of answers) answer();
  flush();
  expect(untrack(tiles).map(({ id, height }) => [id, height])).toEqual([
    ["visitors", 4],
    ["refunds", 2],
    ["sales", 4],
  ]);
  await expect.poll(() => document.activeElement).toBe(menu("refunds"));
});

test("a second change keeps the first one when other data arrives before it is stored", async () => {
  const [tiles, setTiles] = createSignal<readonly DashboardTile[]>(dashboardFixture);
  const onTilesChange = vi.fn<(tiles: readonly DashboardTile[]) => void>();
  const { menu } = renderGrid(() => (
    <DashboardGrid tiles={tiles()} onTilesChange={onTilesChange as never} />
  ));
  const live = (label: string) => {
    setTiles((now) => now.map((tile) => ({ ...tile, label })));
    flush();
  };
  menu("visitors").focus();
  await userEvent.keyboard("{Alt>}{ArrowRight}{/Alt}");
  live("1");
  menu("sales").focus();
  await userEvent.keyboard("{Alt>}{Shift>}{ArrowDown}{/Shift}{/Alt}");
  live("2");
  menu("refunds").focus();
  await userEvent.keyboard("{Delete}");
  expect(onTilesChange).toHaveBeenCalledTimes(3);
  expect(
    onTilesChange.mock.lastCall![0].map(({ id, label, x, height }) => [id, label, x, height]),
  ).toEqual([
    ["visitors", "2", 4, 2],
    ["orders", "2", 0, 2],
    ["sales", "2", 0, 5],
  ]);
});

test("holding Delete removes one tile", async () => {
  const { menu, order } = renderGrid(() => <DashboardGrid defaultTiles={dashboardFixture} />);
  menu("visitors").focus();
  await userEvent.keyboard("{Delete>4/}");
  await expect.poll(order).toEqual(["orders", "refunds", "sales"]);
  await expect.poll(() => document.activeElement).toBe(menu("orders"));
});

test("the menu closes when its tile goes or the grid turns read only", async () => {
  const [tiles, setTiles] = createSignal<readonly DashboardTile[]>(dashboardFixture);
  const [readOnly, setReadOnly] = createSignal(false);
  const { menu } = renderGrid(() => <DashboardGrid tiles={tiles()} readOnly={readOnly()} />);
  await userEvent.click(menu("orders"));
  await expect.poll(openMenu).not.toBeNull();
  setTiles(dashboardFixture.filter(({ id }) => id !== "orders"));
  await expect.poll(openMenu).toBeNull();
  await expect.poll(() => document.activeElement).toBe(menu("refunds"));
  await userEvent.click(menu("sales"));
  await expect.poll(openMenu).not.toBeNull();
  setReadOnly(true);
  await expect.poll(openMenu).toBeNull();
});

test("focus goes to the first tile when the app replaces them all", async () => {
  const [tiles, setTiles] = createSignal<readonly DashboardTile[]>(dashboardFixture);
  const { menu } = renderGrid(() => <DashboardGrid tiles={tiles()} />);
  menu("orders").focus();
  setTiles(dashboardFixture.map((tile) => ({ ...tile, id: `new-${tile.id}` })));
  flush();
  await expect.poll(() => document.activeElement).toBe(menu("new-visitors"));
});

test("a drag follows tiles that change, and ends when its tile goes", async () => {
  const [tiles, setTiles] = createSignal<readonly DashboardTile[]>(dashboardFixture);
  const onTilesChange = vi.fn<(tiles: readonly DashboardTile[]) => void>();
  const { host, tile } = renderGrid(() => (
    <DashboardGrid tiles={tiles()} onTilesChange={onTilesChange as never} />
  ));
  const isDragging = () => tile("sales")?.dataset["dragging"] === "move";
  const rows = () =>
    host
      .querySelector<HTMLElement>(".culmen-dashboard-grid__grid")!
      .style.getPropertyValue("--culmen-dashboard-grid-rows");
  const point = await dragTile(tile("sales"), -150);
  expect(isDragging()).toBe(true);
  expect(rows()).toBe("6");
  setTiles((now) => [...now, { id: "extra", label: "Extra", x: 0, y: 6, width: 4, height: 3 }]);
  flush();
  expect(isDragging()).toBe(true);
  expect(rows()).toBe("9");
  const top = () => tile("sales").getBoundingClientRect().top;
  const at = top();
  setTiles((now) => [...now, { id: "first", label: "First", x: 0, y: 0, width: 12, height: 1 }]);
  flush();
  expect(untrack(tiles)).toHaveLength(6);
  expect(Math.abs(top() - at)).toBeLessThan(1);
  setTiles((now) => now.filter(({ id }) => id !== "sales"));
  flush();
  expect(host.querySelector("[data-dragging]")).toBeNull();
  point("pointerup", -150);
  await nextFrame();
  expect(onTilesChange).not.toHaveBeenCalled();
});

test("a resize that reaches over another tile does not scroll what is in it", async () => {
  const { tile } = renderGrid(() => (
    <DashboardGrid defaultTiles={dashboardFixture}>
      {(shown) => (
        <div class="long" style={{ "block-size": "4rem", "overflow-y": "auto" }}>
          <div style={{ "block-size": shown.id === "refunds" ? "40rem" : "1rem" }} />
        </div>
      )}
    </DashboardGrid>
  ));
  const long = tile("refunds").querySelector<HTMLElement>(".long")!;
  const corner = tile("sales").querySelector(".culmen-dashboard-grid__corner")!;
  const { x, y } = corner.getBoundingClientRect();
  const by = long.getBoundingClientRect().bottom - y - 15;
  const point = await dragTile(tile("sales"), by, "corner");
  for (let frames = 0; frames < 5; frames++) await nextFrame();
  expect(document.elementsFromPoint(x + 5, y + 5 + by)).toContain(long);
  expect(long.scrollTop).toBe(0);
  point("pointerup", by);
});

test("a drag near the edge scrolls the page, and the tile stays under the pointer", async () => {
  const { host, tile } = renderGrid(() => <DashboardGrid defaultTiles={dashboardFixture} />);
  Object.assign(host.style, { blockSize: "300px", overflowY: "auto" });
  const { y } = tile("orders").getBoundingClientRect();
  const by = host.getBoundingClientRect().bottom - y - 40;
  const point = await dragTile(tile("orders"), by);
  await expect.poll(() => host.scrollTop).toBeGreaterThan(40);
  expect(Math.abs(tile("orders").getBoundingClientRect().y - y - by)).toBeLessThan(20);
  point("pointerup", by);
});

test("a tile that a key moves out of view is scrolled back into it", async () => {
  const { host, tile, menu } = renderGrid(() => <DashboardGrid defaultTiles={dashboardFixture} />);
  Object.assign(host.style, { blockSize: "200px", overflowY: "auto" });
  menu("orders").focus();
  await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
  await expect.poll(() => host.scrollTop).toBeGreaterThan(0);
  const { top, bottom } = host.getBoundingClientRect();
  const shown = tile("orders").getBoundingClientRect();
  expect(shown.top).toBeGreaterThanOrEqual(top - 1);
  expect(shown.bottom).toBeLessThanOrEqual(bottom + 1);
});

test("the keys of a screen reader and the browser change no tile", async () => {
  const onTilesChange = vi.fn<(tiles: readonly DashboardTile[]) => void>();
  const { menu } = renderGrid(() => (
    <DashboardGrid defaultTiles={dashboardFixture} onTilesChange={onTilesChange as never} />
  ));
  menu("visitors").focus();
  await userEvent.keyboard("{Control>}{Alt>}{ArrowRight}{/Alt}{/Control}");
  await userEvent.keyboard("{Control>}{Delete}{/Control}");
  await userEvent.keyboard("{Meta>}{Backspace}{/Meta}");
  expect(onTilesChange).not.toHaveBeenCalled();
});

test("storing the tiles before a change undoes it", async () => {
  const [tiles, setTiles] = createSignal<readonly DashboardTile[]>(dashboardFixture);
  let before: readonly DashboardTile[] = [];
  const { menu, order } = renderGrid(() => (
    <DashboardGrid
      tiles={tiles()}
      onTilesChange={(next, { change }) => {
        before = change.before;
        setTiles(next);
      }}
    />
  ));
  menu("orders").focus();
  await userEvent.keyboard("{Delete}");
  await expect.poll(order).toHaveLength(3);
  setTiles(before);
  flush();
  expect(order()).toEqual(["visitors", "orders", "refunds", "sales"]);
});

test("a move updates what a tile shows in place, and no other tile", async () => {
  const [tiles, setTiles] = createSignal<readonly DashboardTile[]>(dashboardFixture);
  const drawn = vi.fn<(id: string) => void>();
  const { menu, tile } = renderGrid(() => (
    <DashboardGrid tiles={tiles()} onTilesChange={(next) => setTiles(structuredClone(next))}>
      {(shown) => {
        const text = createMemo(() => {
          drawn(shown.id);
          return `${shown.width} by ${shown.height}`;
        });
        return <span class="size">{text()}</span>;
      }}
    </DashboardGrid>
  ));
  drawn.mockClear();
  const span = tile("sales").querySelector(".size");
  menu("sales").focus();
  await userEvent.keyboard("{Alt>}{Shift>}{ArrowDown}{/Shift}{/Alt}");
  await expect.poll(() => tile("sales").textContent).toContain("12 by 5");
  expect(tile("sales").querySelector(".size")).toBe(span);
  expect(drawn.mock.calls).toEqual([["sales"]]);
});

test.each([true, false])(
  "a field in a tile keeps its text and focus while a store changes the tiles (moves nodes: %s)",
  async (movesNodes) => {
    const { moveBefore } = Element.prototype as { moveBefore?: unknown };
    if (!movesNodes) Object.assign(Element.prototype, { moveBefore: undefined });
    onTestFinished(() => {
      Object.assign(Element.prototype, { moveBefore });
    });
    const [tiles, setTiles] = createStore<{ all: (DashboardTile & { note?: string })[] }>({
      all: structuredClone([...dashboardFixture]),
    });
    const { host, tile, order } = renderGrid(() => (
      <DashboardGrid tiles={tiles.all}>
        {(shown) => (
          <>
            <input class="note" aria-label={`Note for ${shown.id}`} />
            <Show when={shown.note}>{(note) => <b>{note()}</b>}</Show>
          </>
        )}
      </DashboardGrid>
    ));
    const note = () => tile("sales").querySelector<HTMLInputElement>(".note")!;
    await userEvent.click(note());
    await userEvent.keyboard("ab");
    setTiles(({ all }) => {
      all[3]!.label = "Sales today";
      all[3]!.note = "562";
      all[3]!.y = 0;
      for (const other of all.slice(0, 3)) other.y = 5;
    });
    flush();
    expect(order()).toEqual(["sales", "visitors", "orders", "refunds"]);
    await nextFrame();
    await nextFrame();
    await userEvent.keyboard("c{Backspace}d");
    expect(note().value).toBe("abd");
    expect(document.activeElement).toBe(note());
    expect(tile("sales").textContent).toContain("Sales today");
    expect(tile("sales").textContent).toContain("562");
    setTiles((draft) => {
      draft.all = draft.all.filter(({ id }) => id !== "orders");
    });
    flush();
    await Promise.resolve();
    expect(document.activeElement).toBe(note());
    setTiles((draft) => {
      draft.all = [];
    });
    flush();
    expect(host.textContent).toContain("No tiles yet");
    await expect.poll(() => document.activeElement!.textContent).toBe("No tiles yet");
  },
);

test("a chart takes the size of its tile, before and after it is resized", async () => {
  const { host, tile, menu } = renderGrid(() => (
    <DashboardGrid defaultTiles={dashboardFixture}>
      {(shown) => (
        <Show when={shown.id === "sales"}>
          <div>
            <Chart
              aria-label="Sales"
              x="month"
              data={[
                { month: "May", sales: 3 },
                { month: "June", sales: 5 },
              ]}
              series={[{ key: "sales", label: "Sales" }]}
            />
          </div>
        </Show>
      )}
    </DashboardGrid>
  ));
  const content = tile("sales").querySelector<HTMLElement>(".culmen-dashboard-grid__content")!;
  const fits = () => {
    const svg = content.querySelector("svg.culmen-chart__svg");
    const figure = content.querySelector("figure")!.getBoundingClientRect();
    return (
      svg !== null &&
      Math.round(svg.getBoundingClientRect().height) ===
        content.querySelector(".culmen-chart__plot")!.clientHeight &&
      Math.round(figure.height) ===
        content.clientHeight - parseFloat(getComputedStyle(content).paddingBlockEnd) &&
      content.scrollHeight === content.clientHeight &&
      content.scrollWidth === content.clientWidth
    );
  };
  const height = () => content.querySelector("svg.culmen-chart__svg")!.clientHeight;
  await expect.poll(fits).toBe(true);
  const before = height();
  menu("sales").focus();
  await userEvent.keyboard("{Alt>}{Shift>}{ArrowDown}{ArrowDown}{ArrowLeft}{/Shift}{/Alt}");
  await expect.poll(height).toBe(before + 144);
  await expect.poll(fits).toBe(true);
  await userEvent.keyboard("{Alt>}{Shift>}{ArrowUp}{ArrowUp}{/Shift}{/Alt}");
  await expect.poll(height).toBe(before);
  await expect.poll(fits).toBe(true);
  host.style.inlineSize = "360px";
  await expect.poll(() => content.querySelector("svg")!.clientWidth).toBeLessThan(360);
  await expect.poll(fits).toBe(true);
});

test("a grid that was hidden takes changes once it shows", async () => {
  const { host, menu, order } = renderGrid(() => <DashboardGrid defaultTiles={dashboardFixture} />);
  host.style.display = "none";
  await new Promise((resolve) => requestAnimationFrame(resolve));
  host.style.display = "";
  menu("sales").focus();
  await userEvent.keyboard("{Alt>}{ArrowUp}{/Alt}");
  await expect.poll(order).toEqual(["sales", "visitors", "orders", "refunds"]);
});

test("an id with spaces and quotes works, and a repeated id shows both tiles", async () => {
  const id = `a "b" c`;
  const tiles = [
    { id, label: "One", x: 0, y: 0, width: 6, height: 2 },
    { id, label: "Two", x: 0, y: 0, width: 40, height: 0 },
  ];
  const { host } = renderGrid(() => <DashboardGrid defaultTiles={tiles} />);
  const buttons = () => [...host.querySelectorAll<HTMLElement>(".culmen-dashboard-grid__menu")];
  expect(buttons()).toHaveLength(2);
  const hint = buttons()[0]!.getAttribute("aria-describedby")!;
  expect(document.getElementById(hint)?.textContent).toContain("Alt and an arrow key");
  buttons()[0]!.focus();
  await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
  await expect
    .poll(() => [...host.querySelectorAll("h3")].map(({ textContent }) => textContent))
    .toEqual(["Two", "One"]);
});
