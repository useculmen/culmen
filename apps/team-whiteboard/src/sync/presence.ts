import { yjsPeople } from "@culmen/core/adapters/yjs";
import type { WhiteboardPoint } from "@culmen/core/engines/whiteboard";
import { createSignal, onCleanup } from "solid-js";
import type { Awareness } from "y-protocols/awareness";
import type { User } from "./people.ts";

interface BoardPlace {
  pointer: WhiteboardPoint | null;
  selection: readonly string[];
}

export const createPresence = (awareness: Awareness, user: User) => {
  const people = yjsPeople<BoardPlace>(awareness, { kind: "person", ...user });
  const [others, setOthers] = createSignal(people.others());
  let place: BoardPlace = { pointer: null, selection: [] };
  const move = (part: Partial<BoardPlace>) => {
    place = { ...place, ...part };
    people.moveTo(place);
  };
  onCleanup(people.subscribe(() => setOthers(people.others())));
  onCleanup(people.destroy);

  return {
    others: () =>
      others().map(({ key, name = "", place: at }) => ({
        id: key,
        name,
        pointer: at?.pointer ?? null,
        selection: at?.selection ?? [],
      })),
    users: () => [
      ...new Map(
        [user, ...others()].map(({ id, name = "" }) => [id, { id, name }] as const),
      ).values(),
    ],
    point: (pointer: WhiteboardPoint | null) => move({ pointer }),
    select: (selection: readonly string[]) => move({ selection }),
  };
};
