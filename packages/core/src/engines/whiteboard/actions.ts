import type { ActionSpec, DataSpec } from "../../contract.ts";
import { whiteboardColors } from "./contract.ts";
import { whiteboardTemplates } from "./templates.ts";

export const addableKinds = [
  ...(Object.keys(whiteboardTemplates) as (keyof typeof whiteboardTemplates)[]),
  "connector",
] as const;

const id = {
  type: "string",
  required: true,
  holds: "The id of the object",
} as const satisfies DataSpec;

const color = {
  type: "option",
  options: whiteboardColors,
  holds: "The color of a note, a shape, a connector or a drawing",
} as const satisfies DataSpec;

export const whiteboardActions = {
  readBoard: {
    summary:
      "Read the objects of the board as people read them, with their ids, texts, places and sizes",
    inputs: {
      frame: { type: "string", holds: "The id of a frame, to read only what is in it" },
      offset: { type: "number", holds: "How many objects to skip. Starts at 0" },
      limit: { type: "number", required: true, holds: "The most objects to return" },
    },
    effect: "read",
  },
  addObjects: {
    summary:
      "Add objects to the board. Without a place, each goes where there is room, and in a frame it goes inside. Put a frame and what is in it in one call",
    inputs: {
      objects: {
        type: "list",
        required: true,
        most: 100,
        of: {
          kind: {
            type: "option",
            options: addableKinds,
            required: true,
            holds: "What to add",
          },
          name: {
            type: "string",
            holds:
              "A name of your own, by which other objects in this call refer to this one in frame, from and to",
          },
          text: { type: "string", holds: "The text of the object, or the title of a frame" },
          color,
          frame: { type: "string", holds: "The id or the name of the frame that it goes in" },
          x: { type: "number", holds: "The left edge on the board. Give y too" },
          y: { type: "number", holds: "The top edge on the board. Give x too" },
          width: { type: "number", holds: "The width, when the usual one does not fit" },
          height: { type: "number", holds: "The height, when the usual one does not fit" },
          from: {
            type: "string",
            holds: "The id or the name of the object where a connector starts",
          },
          to: { type: "string", holds: "The id or the name of the object where a connector ends" },
        },
        holds: "The objects, in the order in which people read them",
      },
    },
    effect: "change",
  },
  changeObjects: {
    summary: "Change the text, color, place, size or frame of objects. What you leave out stays",
    inputs: {
      objects: {
        type: "list",
        required: true,
        most: 100,
        of: {
          id,
          text: { type: "string", holds: "The new text. Empty text clears it" },
          color,
          x: { type: "number", holds: "The new left edge. What is in a frame moves with it" },
          y: { type: "number", holds: "The new top edge" },
          width: { type: "number", holds: "The new width" },
          height: { type: "number", holds: "The new height" },
          frame: {
            type: "string",
            holds: "The id of the frame to put it in. Empty text takes it out of its frame",
          },
        },
        holds: "The objects to change",
      },
    },
    effect: "change",
  },
  removeObjects: {
    summary: "Remove objects from the board. What is in a removed frame goes too",
    inputs: {
      ids: { type: "list", required: true, of: "string", holds: "The ids of the objects" },
    },
    effect: "change",
  },
} as const satisfies Record<string, ActionSpec>;
