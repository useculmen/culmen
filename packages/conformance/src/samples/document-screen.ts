import type { DocumentChange } from "@culmen/core/engines/document";

export interface Sent {
  id: string;
  from: "user" | "assistant";
  text: string;
}

export type Suggested = Omit<DocumentChange, "id">;

export const plannerDelay = 600;
export const outside = { kind: "agent", id: "outside", name: "Another agent" } as const;

export const fits = (text: string, { before }: Pick<DocumentChange, "before">) =>
  before === "" ? text.trim() === "" : text.split(before).length === 2;

export const countOf = (count: number) => (count === 1 ? "1 change" : `${count} changes`);

export const firstMessages: readonly Sent[] = [
  { id: "ask", from: "user", text: "Make the rollout safer. Use what we learned in the pilot." },
  {
    id: "answer",
    from: "assistant",
    text: "I suggest 3 changes: more time after step 2, a week at half of the customers, and the stricter limit from the pilot.",
  },
];
