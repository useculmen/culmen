import type { SavedView } from "@culmen/core/engines/views";
import type { Run, Ticket } from "./run.ts";
import type { Workflow } from "./steps.ts";

export interface AskOptions {
  runs: readonly Run[];
  signal: AbortSignal;
  changing: SavedView | undefined;
}

export interface Backend {
  tickets: readonly Ticket[];
  read: () => Promise<{ published: Workflow; runs: readonly Run[] }>;
  publish: (workflow: Workflow) => Promise<void>;
  onRun: (listener: (run: Run) => void) => () => void;
  start: (run: Run, workflow: Workflow) => Promise<void>;
  cancel: (runId: string) => Promise<void>;
  ask: (question: string, options: AskOptions) => AsyncIterable<string>;
}
