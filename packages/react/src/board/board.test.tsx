import "@culmen/css/board.css";
import "@culmen/css/button.css";
import "@culmen/css/icon-button.css";
import "@culmen/css/icon.css";
import "@culmen/css/menu.css";
import { boardColumns } from "@culmen/conformance/samples/board";
import {
  boardFixture,
  describeBoard,
  describeSharedBoard,
  type RenderShared,
} from "@culmen/conformance/board";
import { useSyncExternalStore, type ReactNode } from "react";
import { expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { componentsDrawn } from "../story-support/drawn.ts";
import { mount, mountWith } from "../story-support/mount.tsx";
import { Board } from "./board.tsx";
import type { BoardCard } from "./types.ts";

describeBoard(({ class: className, ...props }, container) =>
  mount(
    <Board
      aria-label="Launch plan"
      columns={boardFixture.columns}
      defaultCards={boardFixture.cards}
      {...props}
      className={className}
    />,
    container,
  ),
);

function SharedBoard({ you }: { you: Parameters<RenderShared>[0] }) {
  const cards = useSyncExternalStore(you.cards.subscribe, you.cards.records);
  return (
    <Board
      aria-label="Launch plan"
      columns={boardColumns}
      cards={cards}
      people={you.people}
      onCardsChange={(_, { move }) => you.applyMove(move)}
    />
  );
}

describeSharedBoard((you, container) => mount(<SharedBoard you={you} />, container));

const show = <T,>(first: T, view: (given: T) => ReactNode) => {
  const host = document.body.appendChild(document.createElement("div"));
  const { dispose, set } = mountWith(first, view, host);
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  const handleOf = (id: string) =>
    host.querySelector<HTMLElement>(`[data-card="${id}"] > .culmen-board__handle`)!;
  return { host, set, handleOf };
};

test("a second move keeps the first one when the app stores changes late", async () => {
  const answers: (readonly BoardCard[])[] = [];
  const { host, set, handleOf } = show<readonly BoardCard[]>(boardFixture.cards, (cards) => (
    <Board
      columns={boardFixture.columns}
      cards={cards}
      onCardsChange={(next) => answers.push(next)}
    />
  ));
  for (const id of ["copy", "photos"]) {
    handleOf(id).focus();
    await userEvent.keyboard(" {ArrowRight} ");
  }
  expect(answers).toHaveLength(2);
  for (const answer of answers) set(answer);
  const columnOf = (id: string) => handleOf(id).closest("section")!.querySelector("h3")!;
  expect(host.querySelectorAll("[data-card]")).toHaveLength(4);
  for (const id of ["copy", "photos", "page"]) {
    expect(columnOf(id).textContent).toBe(boardFixture.columns[1]!.label);
  }
});

test("a column whose id has a space keeps its name", () => {
  const { host } = show(null, () => (
    <Board columns={[{ id: "In progress", label: "In progress" }]} defaultCards={[]} />
  ));
  const id = host.querySelector("section")!.getAttribute("aria-labelledby")!;
  expect(document.getElementById(id)!.textContent).toBe("In progress");
});

test("a button on a card takes its own click", async () => {
  const onCardPress = vi.fn<() => void>();
  const assign = vi.fn<() => void>();
  const { host } = show(null, () => (
    <Board
      columns={boardFixture.columns}
      defaultCards={boardFixture.cards}
      onCardPress={onCardPress}
    >
      {() => (
        <button type="button" className="assign" onClick={assign}>
          Assign
        </button>
      )}
    </Board>
  ));
  await userEvent.click(host.querySelector(".assign")!);
  expect(assign).toHaveBeenCalledOnce();
  expect(onCardPress).not.toHaveBeenCalled();
});

test("a move draws only the moved card again when the app builds new cards each time", async () => {
  const drawn = vi.fn<(id: string) => void>();
  const content = (card: BoardCard) => {
    drawn(card.id);
    return card.column;
  };
  const { host, set, handleOf } = show<readonly BoardCard[]>(boardFixture.cards, (cards) => (
    <Board
      columns={boardFixture.columns}
      cards={cards}
      onCardsChange={(next) => set(next.map((card) => ({ ...card })))}
    >
      {content}
    </Board>
  ));
  drawn.mockClear();
  handleOf("copy").focus();
  await userEvent.keyboard(" ");
  const held = await componentsDrawn(() => userEvent.keyboard("{ArrowRight}"));
  expect(held.filter((name) => name === "CardParts")).toHaveLength(1);
  await userEvent.keyboard(" ");
  await expect
    .poll(() => host.querySelector('[data-card="copy"] .culmen-board__content')!.textContent)
    .toBe("doing");
  expect(new Set(drawn.mock.calls.map(([id]) => id))).toEqual(new Set(["copy"]));
  expect(document.activeElement).toBe(handleOf("copy"));
});
