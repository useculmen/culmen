import "@culmen/css/avatar.css";
import "@culmen/css/board.css";
import "@culmen/css/stack.css";
import "@culmen/css/text.css";
import { Avatar } from "@culmen/solid/avatar";
import { Board } from "@culmen/solid/board";
import { Stack } from "@culmen/solid/stack";
import { Text } from "@culmen/solid/text";
import { useContext } from "solid-js";
import { PlannerContext } from "../plan/planner.ts";
import { nameOf, showDates, statuses, withProgress, type Status } from "../plan/task.ts";

const columns = statuses.map((status) => ({ id: status, label: status }));

export function BoardView(props: { onOpen: (id: string) => void }) {
  const planner = useContext(PlannerContext);
  return (
    <Board
      class="fill"
      aria-label="Tasks by status"
      headingLevel={2}
      columns={columns}
      cards={planner.tasks().map((task) => ({ ...task, column: task.status }))}
      onCardPress={(card) => props.onOpen(card.id)}
      onCardsChange={(cards, { move: { card, to } }) =>
        planner.save(
          cards.map(({ column, ...task }) => withProgress({ ...task, status: column as Status })),
          `Moved ${planner.labelOf(card)} to ${to}`,
        )
      }
    >
      {(card) => (
        <Stack direction="row" align="center" gap="2">
          <Avatar name={nameOf(card.owner)} size="sm" />
          <Text size="sm" tone="muted">
            {showDates(card)}
          </Text>
        </Stack>
      )}
    </Board>
  );
}
