import { keepEqual } from "@culmen/core";
import type { WhiteboardPerson, WhiteboardPoint } from "@culmen/core/engines/whiteboard";
import { createSignal, onCleanup } from "solid-js";
import type { Awareness } from "y-protocols/awareness";
import type { User } from "./people.ts";

const tellEvery = 50;

export const createPresence = (awareness: Awareness, user: User) => {
  const read = () =>
    [...awareness.getStates()].flatMap(([client, state]) => {
      const {
        user: other,
        pointer,
        selection,
      } = state as Partial<WhiteboardPerson> & {
        user?: User;
      };
      return client === awareness.clientID || !other
        ? []
        : [{ user: other, id: String(client), name: other.name, pointer, selection }];
    });
  const [others, setOthers] = createSignal<ReturnType<typeof read>>([]);
  let frame = 0;
  let waiting: ReturnType<typeof setTimeout> | undefined;
  let pointer: WhiteboardPoint | null = null;

  const follow = () => {
    if (frame !== 0) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      setOthers((last) => keepEqual(last, read()));
    });
  };
  const tellPointer = () => {
    clearTimeout(waiting);
    waiting = undefined;
    awareness.setLocalStateField("pointer", pointer);
  };

  awareness.setLocalStateField("user", user);
  awareness.on("change", follow);
  follow();
  onCleanup(() => {
    cancelAnimationFrame(frame);
    clearTimeout(waiting);
    awareness.off("change", follow);
  });

  return {
    others,
    users: () => [
      ...new Map([user, ...others().map((one) => one.user)].map((one) => [one.id, one])).values(),
    ],
    point: (next: WhiteboardPoint | null) => {
      pointer = next;
      if (next === null) tellPointer();
      else waiting ??= setTimeout(tellPointer, tellEvery);
    },
    select: (selection: readonly string[]) => awareness.setLocalStateField("selection", selection),
  };
};
