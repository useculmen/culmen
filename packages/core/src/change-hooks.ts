import type { ChangeOrigin, ChangeSource } from "./change.ts";

type FindOrigin = (source: ChangeSource) => ChangeOrigin | undefined;

let find: FindOrigin | undefined;

export const creditChanges = (findOrigin: FindOrigin) => {
  find = findOrigin;
};

export const originFor: FindOrigin = (source) => find?.(source);

let refused = false;

export const noteRefusal = () => {
  refused = true;
};

export const isAccepted = (run: () => void): boolean => {
  refused = false;
  run();
  return !refused;
};
