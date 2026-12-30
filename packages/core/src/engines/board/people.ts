import { createPresence, type SharedPeople } from "../together/index.ts";
import type { BoardPlace } from "./together.ts";

export const createBoardPresence = (people: SharedPeople<BoardPlace>) =>
  createPresence(people, {
    keyOf: ({ card }) => card,
    placeAt: (card) => ({ card }),
    keyAt: (element) => element.closest<HTMLElement>("[data-card]")?.dataset["card"],
  });
