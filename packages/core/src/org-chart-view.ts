import { nearestInDirection } from "@ui-sdk/core";
import type { TreeController } from "@ui-sdk/core/tree";
import type { ChangeDetails } from "./change.ts";
import type { OrgChartData } from "./org-chart.ts";

const sideways: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
};

const cardOf = (item: Element | null | undefined) =>
  item?.querySelector<HTMLElement>(".culmen-org-chart__card");

const itemAround = (element: Element | null | undefined) =>
  element?.closest<HTMLElement>("[data-person]");

const isChart = (tree: HTMLElement) =>
  getComputedStyle(tree).getPropertyValue("--culmen-org-chart-layout").trim() === "chart";

const showCard = (item: Element | null | undefined) =>
  cardOf(item)?.scrollIntoView({ block: "nearest", inline: "nearest" });

const above = (item: HTMLElement) => {
  const group = item.parentElement!;
  const before = group.matches("[data-stacked]") ? item.previousElementSibling : null;
  return (before as HTMLElement | null) ?? itemAround(group);
};

const below = (item: HTMLElement) => {
  const inside = item.querySelector<HTMLElement>("[data-person]");
  if (inside) return inside;
  return item.parentElement!.matches("[data-stacked]")
    ? (item.nextElementSibling as HTMLElement | null)
    : null;
};

export const createOrgChartView = (controller: TreeController) => {
  let view: HTMLElement | undefined;

  const itemWith = (id: string) =>
    view?.querySelector<HTMLElement>(`[data-person="${CSS.escape(id)}"]`);

  const beside = (item: HTMLElement, direction: readonly [number, number]) => {
    const from = cardOf(item)!.getBoundingClientRect();
    const others = [...view!.querySelectorAll<HTMLElement>("[data-person]")].filter(
      (other) => !other.contains(item) && !item.contains(other),
    );
    const nearest = (people: readonly HTMLElement[]) =>
      nearestInDirection(
        from,
        people.map((other) => ({
          key: other.dataset.person!,
          rect: cardOf(other)!.getBoundingClientRect(),
        })),
        direction,
      );
    return nearest(others.filter((other) => other.ariaLevel === item.ariaLevel)) ?? nearest(others);
  };

  const press = (event: KeyboardEvent, tree: HTMLElement, chart: OrgChartData) => {
    const item = event.target as HTMLElement;
    const id = item.dataset?.person;
    if (id === undefined || event.ctrlKey || event.metaKey || event.shiftKey || !isChart(tree))
      return;
    const isOpen = item.getAttribute("aria-expanded");
    const why = { reason: "list-navigation", event } as const;
    const isUp = event.key === "ArrowUp";
    if (isUp || event.key === "ArrowDown") {
      event.preventDefault();
      if (event.altKey) {
        const inside = chart.branchesIn(id);
        const open = controller.getExpanded();
        controller.setExpanded(
          isUp ? open.filter((other) => !inside.includes(other)) : [...open, ...inside],
          why,
        );
      } else if (!isUp && isOpen === "false") controller.expand(id, why);
      else {
        const next = (isUp ? above : below)(item)?.dataset.person;
        if (next !== undefined) controller.focus(next);
      }
    } else if (sideways[event.key] && !event.altKey) {
      event.preventDefault();
      const next = beside(item, sideways[event.key]!);
      if (next !== undefined) controller.focus(next);
    }
  };

  return {
    watch: (
      element: HTMLElement,
      selected: string | null | undefined,
      chart: () => OrgChartData,
    ) => {
      view = element;
      const tree = element.querySelector<HTMLElement>("[role=tree]")!;
      const first = cardOf((selected != null && itemWith(selected)) || tree);
      if (first) {
        const { left, width } = first.getBoundingClientRect();
        const room = element.getBoundingClientRect();
        element.scrollLeft += left + width / 2 - (room.left + room.width / 2);
      }
      const listeners = new AbortController();
      const { signal } = listeners;
      tree.addEventListener("keydown", (event) => press(event, tree, chart()), {
        capture: true,
        signal,
      });
      tree.addEventListener(
        "focusin",
        ({ target }) => {
          if (target instanceof Element && target.matches("[data-person]:focus-visible"))
            showCard(target);
        },
        { signal },
      );
      return () => {
        listeners.abort();
        view = undefined;
      };
    },
    keepPlace: ({ event }: ChangeDetails) => {
      const card = event?.target instanceof Element && cardOf(itemAround(event.target));
      if (!card) return;
      const { left } = card.getBoundingClientRect();
      requestAnimationFrame(() => {
        if (view && card.isConnected) view.scrollLeft += card.getBoundingClientRect().left - left;
      });
    },
    find: (id: string, event: Event | undefined) => {
      controller.setValue(id, { reason: "item-press", ...(event && { event }) });
      controller.reveal(id);
      requestAnimationFrame(() => showCard(itemWith(id)));
    },
    show: (id: string, chart: OrgChartData) => {
      const closed = chart
        .managersOf(id)
        .filter((manager) => !controller.getExpanded().includes(manager));
      if (closed.length > 0) controller.setExpanded([...controller.getExpanded(), ...closed]);
      requestAnimationFrame(() => showCard(itemWith(id)));
    },
  };
};
