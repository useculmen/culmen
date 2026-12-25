export type LoadStatus = "running" | "failed" | "done";

export type LoadView =
  | "placeholder"
  | "failed"
  | "empty"
  | "no-match"
  | "content"
  | "updating"
  | "stale";

export const loadView = ({
  status,
  empty,
  filtered = false,
}: {
  status: LoadStatus;
  empty: boolean;
  filtered?: boolean | undefined;
}): LoadView => {
  if (status === "running") return empty ? "placeholder" : "updating";
  if (status === "failed") return empty ? "failed" : "stale";
  if (!empty) return "content";
  return filtered ? "no-match" : "empty";
};
