import { yjsPeople, yjsRecords } from "@culmen/core/adapters/yjs";
import {
  moveCard,
  movePatches,
  orderCards,
  type BoardCard,
  type BoardColumn,
  type BoardMove,
  type BoardPlace,
  type MoveRequest,
  type OrderedCard,
} from "@culmen/core/engines/board";
import { createRecordSteps } from "@culmen/core/engines/together";
import { editors, openPlaces } from "./together.ts";

export const boardColumns: readonly BoardColumn[] = [
  { id: "todo", label: "To do" },
  { id: "doing", label: "In progress", limit: 2 },
  { id: "done", label: "Done" },
];

const boardCards: readonly BoardCard[] = [
  { id: "copy", label: "Write the welcome email", column: "todo" },
  { id: "photos", label: "Choose photos for the launch page", column: "todo" },
  { id: "page", label: "Build the launch page", column: "doing" },
  { id: "name", label: "Pick a name", column: "done" },
];

export const openBoard = () => {
  const { places, ...line } = openPlaces(editors.length);
  const [you, tom, planner] = places.map(({ doc, awareness }, index) => {
    const cards = yjsRecords<OrderedCard>(doc.getMap("cards"), {
      textFields: ["label"],
      orderBy: "order",
    });
    const people = yjsPeople<BoardPlace>(awareness, editors[index]!, { tellEvery: 0 });
    const steps = createRecordSteps(cards, { together: [["column", "order"]] });
    const applyMove = (move: BoardMove) => steps.change(movePatches(cards.records(), move));
    return {
      cards,
      people,
      steps,
      applyMove,
      move: (request: MoveRequest) =>
        applyMove(moveCard(boardColumns, cards.records(), request)!.move),
    };
  });
  you!.cards.change(
    orderCards(boardCards).map((after) => ({ type: "added", id: after.id, after })),
  );
  return { ...line, you: you!, tom: tom!, planner: planner! };
};

export const openSharedBoard = () => {
  const opened = openBoard();
  opened.tom.people.moveTo({ card: "photos" });
  opened.planner.people.moveTo({ card: "page" });
  return opened;
};
