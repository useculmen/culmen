import { expect, test } from "vitest";
import {
  editWhiteboard,
  type WhiteboardContent,
  type WhiteboardItem,
} from "../whiteboard/index.ts";
import { readWhiteboard } from "./read-board.ts";

type Board = WhiteboardContent<WhiteboardItem>;

const start: Board = {
  version: 1,
  objects: Array.from({ length: 64 }, (_, index): WhiteboardItem => {
    const place = { id: `${index}`, order: `a${index}V`, x: (index % 8) * 50, y: index * 10 };
    const size = { width: 60, height: 40 };
    const parent = index > 20 && index < 30 ? { parent: "2" } : {};
    if (index % 8 === 2) return { ...place, ...size, kind: "frame", text: "" };
    if (index % 8 !== 3) return { ...place, ...size, ...parent, kind: "note", text: `${index}` };
    const from = { object: `${index - 2}`, x: 0, y: 0 };
    const to = { object: `${index + 1}`, x: 0, y: 0 };
    return { id: place.id, order: place.order, kind: "connector", from, to };
  }),
};

test("a board that changed a little reads as it does from the start", () => {
  let seed = 11;
  const random = (below: number) => {
    seed = (seed * 48_271) % 2_147_483_647;
    return seed % below;
  };
  let board = start;
  readWhiteboard(board);
  for (let step = 0; step < 400; step += 1) {
    const ids = [`${random(64)}`, ...(random(3) === 0 ? [`${random(64)}`] : [])];
    const by = { x: random(200) - 100, y: random(200) - 100 };
    const parent = random(2) === 0 ? { parent: "10" } : {};
    const isMove = random(3) > 0;
    const result = editWhiteboard(
      board,
      isMove
        ? { type: "move", ids, by }
        : random(2) === 0
          ? { type: "put", ids, ...parent }
          : { type: "arrange", ids, layer: "front" },
    );
    if ("problem" in result) continue;
    const { board: next } = result;
    const layers = readWhiteboard(board).layers;
    const read = readWhiteboard(next);
    const changed = next.objects.filter((item, index) => item !== board.objects[index]);
    if (isMove && changed.length <= 8) expect(read.layers).toBe(layers);
    board = next;
    expect(read).toEqual(readWhiteboard(structuredClone(board)));
    readWhiteboard(board);
  }
});
