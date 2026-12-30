import "@culmen/css/board.css";
import "@culmen/css/button.css";
import "@culmen/css/icon-button.css";
import "@culmen/css/icon.css";
import "@culmen/css/menu.css";
import { boardColumns } from "@culmen/conformance/samples/board";
import { boardFixture, describeBoard, describeSharedBoard } from "@culmen/conformance/board";
import { render, type JSX } from "@solidjs/web";
import { createSignal, flush, untrack } from "solid-js";
import { expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { createStoreSignal } from "../store-signal/store-signal.ts";
import { Board, type BoardCard } from "./board.tsx";

describeBoard((props, container) => {
  const dispose = render(
    () => (
      <Board
        aria-label="Launch plan"
        columns={boardFixture.columns}
        defaultCards={boardFixture.cards}
        {...props}
      />
    ),
    container,
  );
  flush();
  return dispose;
});

describeSharedBoard((you, container) => {
  const dispose = render(() => {
    const cards = createStoreSignal(you.cards.subscribe, you.cards.records);
    return (
      <Board
        aria-label="Launch plan"
        columns={boardColumns}
        cards={cards()}
        people={you.people}
        onCardsChange={(_, { move }) => you.applyMove(move)}
      />
    );
  }, container);
  flush();
  return dispose;
});

const renderBoard = (content: () => JSX.Element) => {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(content, host);
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  flush();
  return host;
};

test("a second move keeps the first one when the app stores changes late", async () => {
  const [cards, setCards] = createSignal<readonly BoardCard[]>(boardFixture.cards);
  const answers: (() => void)[] = [];
  const host = renderBoard(() => (
    <Board
      columns={boardFixture.columns}
      cards={cards()}
      onCardsChange={(next) => answers.push(() => setCards(next))}
    />
  ));
  for (const id of ["copy", "photos"]) {
    host.querySelector<HTMLElement>(`[data-card="${id}"] > .culmen-board__handle`)!.focus();
    await userEvent.keyboard(" {ArrowRight} ");
  }
  expect(answers).toHaveLength(2);
  for (const answer of answers) answer();
  flush();
  expect(Object.fromEntries(untrack(cards).map(({ id, column }) => [id, column]))).toEqual({
    copy: "doing",
    photos: "doing",
    page: "doing",
    name: "done",
  });
});

test("a button on a card takes its own click", async () => {
  const onCardPress = vi.fn<() => void>();
  const assign = vi.fn<() => void>();
  const host = renderBoard(() => (
    <Board
      columns={boardFixture.columns}
      defaultCards={boardFixture.cards}
      onCardPress={onCardPress}
    >
      {() => (
        <button type="button" class="assign" onClick={assign}>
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
  const [cards, setCards] = createSignal<readonly BoardCard[]>(boardFixture.cards);
  const drawn = vi.fn<(id: string) => void>();
  const host = renderBoard(() => (
    <Board
      columns={boardFixture.columns}
      cards={cards()}
      onCardsChange={(next) => setCards(next.map((card) => ({ ...card })))}
    >
      {(card) => {
        drawn(card.id);
        return card.column;
      }}
    </Board>
  ));
  drawn.mockClear();
  host.querySelector<HTMLElement>('[data-card="copy"] > .culmen-board__handle')!.focus();
  await userEvent.keyboard(" {ArrowRight} ");
  await expect
    .poll(() => host.querySelector('[data-card="copy"] .culmen-board__content')!.textContent)
    .toBe("doing");
  expect(new Set(drawn.mock.calls.map(([id]) => id))).toEqual(new Set(["copy"]));
});
