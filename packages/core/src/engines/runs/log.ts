import type { RunEvent } from "./events.ts";
import { createLedger, runEventKey } from "./ledger.ts";
import { logOn, type RunLog } from "./record.ts";

export interface RunLogOptions {
  events?: readonly RunEvent[];
  now?: () => number;
  snapshotEvery?: number;
}

export function createRunLog({
  events = [],
  now = Date.now,
  snapshotEvery = 500,
}: RunLogOptions = {}): RunLog {
  const ledger = createLedger(snapshotEvery);
  for (const event of events.toSorted((a, b) => a.seq - b.seq))
    if (!ledger.has(runEventKey(event))) ledger.add(event);
  return logOn(ledger, now).log;
}
