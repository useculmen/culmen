import type { OfferedAction } from "../bridge/offers.ts";
import { toolNoun } from "../bridge/tool-noun.ts";
import type { Job } from "./job.ts";

export const jobActions = (
  read: () => readonly Job[],
  noun: string,
): Record<string, OfferedAction> => ({
  [`read${toolNoun(noun)}`]: {
    spec: {
      summary:
        "Read the work that the app does in the background: what runs, how far it is, what is done and what failed",
      inputs: {},
      effect: "read",
    },
    run: () => ({
      jobs: read().map(({ id, title, description, status, done, total, unit, error }) => ({
        id,
        title,
        status,
        ...(description !== undefined && { description }),
        ...(done !== undefined && { done }),
        ...(total !== undefined && { total }),
        ...(unit !== undefined && { unit }),
        ...(error !== undefined && { error }),
      })),
    }),
  },
});
