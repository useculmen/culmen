import { answerAsks, openAsks, plain, type RowPort, type WorkerPort } from "./ask.ts";
import type { CellEdit, GridOrder, GridQuery, RowSource } from "./source.ts";

type RowQuestion =
  | { type: "query"; query: GridQuery }
  | { type: "get"; ids: readonly string[] }
  | { type: "locate"; ids: readonly string[]; order: GridOrder }
  | { type: "commit"; edits: readonly CellEdit[] };

export const serveRows = <T>(source: Required<RowSource<T>>, port: RowPort) => {
  let last: { text: string; order: GridOrder } | undefined;

  const sameOrder = (order: GridOrder): GridOrder => {
    const text = JSON.stringify(order);
    if (last?.text !== text) last = { text, order };
    return last.order;
  };

  const answer = (question: RowQuestion, signal: AbortSignal) => {
    switch (question.type) {
      case "query": {
        const { offset, limit, ...order } = question.query;
        return source.query({ ...sameOrder(order), offset, limit }, signal);
      }
      case "get":
        return source.get(question.ids, signal);
      case "locate":
        return source.locate(question.ids, sameOrder(question.order), signal);
      case "commit":
        return source.commit(question.edits);
    }
  };

  source.subscribe(answerAsks(port, ["query", "get", "locate", "commit"], answer));
};

export const connectRows = <T>(port: RowPort | WorkerPort): Required<RowSource<T>> => {
  const { ask, subscribe } = openAsks<RowQuestion>(port);
  return {
    query: (query, signal) => ask({ type: "query", query: plain(query) }, signal),
    get: (ids, signal) => ask({ type: "get", ids: [...ids] }, signal),
    locate: (ids, order, signal) =>
      ask({ type: "locate", ids: [...ids], order: plain(order) }, signal),
    commit: (edits) => ask({ type: "commit", edits }),
    subscribe,
  };
};
