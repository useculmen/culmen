export interface Budget {
  used: number;
  limit: number;
  warnAt?: number;
}

export type BudgetTone = "neutral" | "warning" | "danger";

const isSameAmount = (a: number, b: number) =>
  Math.abs(a - b) <= 1e-9 * Math.min(Math.abs(a), Math.abs(b));

const reaches = (used: number, amount: number) => used >= amount || isSameAmount(used, amount);

export const budgetState = ({
  used,
  limit,
  warnAt = 0.8,
}: Budget): { tone: BudgetTone; left: number } => ({
  tone: reaches(used, limit) ? "danger" : reaches(used, limit * warnAt) ? "warning" : "neutral",
  left: isSameAmount(used, limit) ? 0 : limit - used,
});
