import { restoreFields, type Together } from "../../restore-fields.ts";
import { sameValue } from "../../same-value.ts";
import {
  fieldsTogether,
  objectsById,
  type WhiteboardChange,
  type WhiteboardPatch,
} from "./change.ts";
import {
  isWhiteboardConnector,
  type WhiteboardContent,
  type WhiteboardObject,
} from "./contract.ts";
import { isInLoop } from "./read.ts";
import { whiteboardEditResult, type WhiteboardEditResult } from "./edit.ts";

type Changed<O extends WhiteboardObject> = Extract<WhiteboardPatch<O>, { type: "changed" }>;

const restore = <O extends WhiteboardObject>(
  object: O,
  patch: Pick<Changed<O>, "before" | "after">,
) => restoreFields(object, patch, fieldsTogether as Together<O>);

const withoutPlace = <O extends WhiteboardObject>({ before, after }: Changed<O>) => {
  const { parent: _from, order: _below, ...earlier } = before;
  const { parent: _to, order: _above, ...later } = after;
  return { before: earlier as Partial<O>, after: later as Partial<O> };
};

const changesParent = <O extends WhiteboardObject>({ before, after }: Changed<O>) =>
  before.parent !== after.parent;

const usedBy = (object: WhiteboardObject) => [
  object.parent,
  ...(isWhiteboardConnector(object) ? [object.from.object, object.to.object] : []),
];

export const undoWhiteboardChange = <O extends WhiteboardObject>(
  board: WhiteboardContent<O>,
  change: WhiteboardChange<O>,
): WhiteboardEditResult<O> => {
  const objects = objectsById(board);
  const leaving = new Set<string>();
  for (const patch of change.objects) {
    const object = objects.get(patch.id);
    if (patch.type === "removed") {
      if (!object) objects.set(patch.id, patch.before);
    } else if (object && patch.type === "changed") {
      const wasPutSince = changesParent(patch) && object.parent !== patch.after.parent;
      objects.set(patch.id, restore(object, wasPutSince ? withoutPlace(patch) : patch));
    } else if (object && patch.type === "added" && sameValue(object, patch.after)) {
      leaving.add(patch.id);
    }
  }
  const were = objectsById(board);
  for (const patch of change.objects) {
    const object = were.get(patch.id);
    if (object && patch.type === "changed" && changesParent(patch) && isInLoop(objects, patch.id))
      objects.set(patch.id, restore(object, withoutPlace(patch)));
  }
  const keepUsed = (object: O) => {
    for (const id of usedBy(object)) {
      const used = id === undefined || !leaving.delete(id) ? undefined : objects.get(id);
      if (used) keepUsed(used);
    }
  };
  for (const object of objects.values()) if (!leaving.has(object.id)) keepUsed(object);
  for (const id of leaving) objects.delete(id);
  return whiteboardEditResult(board, { ...board, objects: [...objects.values()] });
};
