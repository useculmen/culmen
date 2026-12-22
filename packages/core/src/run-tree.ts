import type { AgentStatusState } from "./agent-progress.ts";

export interface RunRow {
  id: string;
  title: string;
  state: AgentStatusState;
  agent?: string;
  waiting?: number;
  children?: readonly RunRow[];
}

const waitingBelow = (run: RunRow): number =>
  (run.children ?? []).reduce((sum, child) => sum + waitingIn(child), 0);

export const waitingIn = (run: RunRow): number => run.waiting ?? waitingBelow(run);

export const waitingOwn = (run: RunRow): number => Math.max(0, waitingIn(run) - waitingBelow(run));

export const isRunBranch = (run: RunRow) => (run.children?.length ?? 0) > 0;

export const runBranches = (runs: readonly RunRow[]): string[] =>
  runs.flatMap((run) => (isRunBranch(run) ? [run.id, ...runBranches(run.children!)] : []));
