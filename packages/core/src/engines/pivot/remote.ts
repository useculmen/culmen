import { answerAsks, openAsks, plain, type RowPort, type WorkerPort } from "../grid/ask.ts";
import type { PivotQuery, PivotSource } from "./source.ts";

interface PivotQuestion {
  type: "pivot";
  query: PivotQuery;
}

export const servePivot = (source: PivotSource, port: RowPort) => {
  const tell = answerAsks<PivotQuestion>(
    port,
    ["pivot"],
    ({ query }, signal) => source.query(query, signal),
    "pivot-changed",
  );
  source.subscribe?.(() => tell([]));
};

export const connectPivot = (port: RowPort | WorkerPort): Required<PivotSource> => {
  const { ask, subscribe } = openAsks<PivotQuestion>(port, "pivot-changed");
  return {
    query: (query, signal) => ask({ type: "pivot", query: plain(query) }, signal),
    subscribe,
  };
};
