import type { PlanStepStatus } from "@culmen/core";
import {
  isRunEnded,
  type Answer,
  type RunCommand,
  type RunLog,
  type RunPort,
} from "@culmen/core/engines/runs";
import { createAgent, liveClock, pastClock, type Agent, type Clock } from "./agent.ts";

const second = 1000;
const minute = 60 * second;

interface Start {
  id: string;
  name: string;
  title: string;
  clock?: Clock;
  parentId?: string;
}

type StartAgent = (start: Start) => Agent;
type Continue = () => Promise<void>;

const isApproved = (answer: Answer) => answer.kind === "approval" && answer.decision === "approve";

const oldRetry = `export const upload = async (file: File) => {
  while (true) {
    const response = await send(file);
    if (response.ok) return response;
  }
};
`;

const newRetry = `export const upload = async (file: File) => {
  for (let attempt = 1; attempt <= attempts; attempt++) {
    const response = await send(file);
    if (response.ok) return response;
    await wait(2 ** attempt * 100);
  }
  throw new UploadError(file.name);
};
`;

const plans = [
  ["Copy the invoice table", "Compare the totals", "Switch reads to the new API"],
  [
    "Copy the invoice table",
    "Compare the totals",
    "Read from both for one day",
    "Switch reads to the new API",
  ],
];

const finishes = async (run: Promise<unknown>) => {
  try {
    await run;
    return true;
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return false;
    throw error;
  }
};

const writeNotes = async (start: StartAgent) => {
  const agent = start({
    id: "notes",
    name: "Docs agent",
    title: "Write the notes for release 2.4",
    clock: pastClock(Date.now() - 58 * minute),
  });
  agent.prompt("Write the notes for release 2.4. Keep them short.");
  await agent.useTool("list_changes", "since: 2.3", 2 * minute, "31 merged changes");
  agent.spend(0.42);
  await agent.say("Eleven of the 31 changes matter to people. I wrote one line for each.");
  await agent.useTool("open_pull_request", "docs: notes for 2.4", minute, "Opened");
  agent.setStatus("done");
};

const upgradeDates = async (start: StartAgent) => {
  const agent = start({
    id: "dates",
    name: "Upkeep agent",
    title: "Upgrade the date library",
    clock: pastClock(Date.now() - 36 * minute),
  });
  agent.prompt("Upgrade the date library to the newest version.");
  await agent.useTool("update_package", "dates: 4.0", minute, "Updated");
  await agent.useTool("run_tests", "all", 4 * minute, "14 of 812 tests failed", "failed");
  agent.spend(1.1);
  await agent.say(
    "Version 4 rounds weeks in another way, and 14 tests depend on the old way. I stopped before I changed what people see.",
  );
  agent.setStatus("failed");
};

const moveBilling = async (start: StartAgent): Promise<Continue> => {
  const agent = start({
    id: "billing",
    name: "Billing agent",
    title: "Move billing to the new API",
    clock: pastClock(Date.now() - 12 * minute),
  });
  const propose = (version: number) => {
    agent.plan(version, plans[Math.min(version, plans.length) - 1]!);
    return agent.ask({
      kind: "approval",
      id: `plan-${version}`,
      title: "Move billing to the new API",
      effect: "consequential",
      about: { type: "plan", version },
    });
  };
  agent.prompt("Move billing to the new API. Do not lose an invoice.");
  await agent.useTool("read_code", "billing", 2 * minute, "18 files use the old API");
  agent.spend(1.84);
  await agent.say("I made a plan. Read it before I start, because step 3 changes live reads.");
  let request = propose(1);
  agent.goLive();

  return async () => {
    let version = 1;
    let answer = await request.answered;
    while (answer.kind === "approval" && answer.decision === "revise") {
      await agent.say("I changed the plan as you asked. Please read it again.");
      version += 1;
      request = propose(version);
      answer = await request.answered;
    }
    if (!isApproved(answer)) {
      agent.setStatus("canceled");
      return;
    }
    const labels = plans[Math.min(version, plans.length) - 1]!;
    const show = (...statuses: PlanStepStatus[]) => agent.plan(version, labels, statuses);
    show("running");
    const copying = finishes(copyInvoices(start));
    const comparing = finishes(compareTotals(start, copying));
    const giveUp = async (reason: string) => {
      show("failed", "skipped", ...labels.slice(2).map(() => "skipped" as const));
      await agent.say(reason);
      agent.setStatus("failed");
    };
    await agent.say("The new API needs a key for live data.");
    const { answered } = agent.ask({
      kind: "approval",
      id: "key",
      title: "Create an API key for billing",
      description: "The key can read and write every invoice until someone removes it.",
      effect: "consequential",
    });
    if (!isApproved(await answered)) {
      await Promise.all([copying, comparing]);
      await giveUp("Without a key I cannot go on, so billing stays on the old API.");
      return;
    }
    await agent.useTool("create_api_key", "scope: billing", second, "Created");
    if (!(await copying)) {
      await giveUp("The copy was canceled, so billing stays on the old API.");
      return;
    }
    show("done", "running");
    if (!(await comparing)) {
      await giveUp("Nobody compared the totals, so billing stays on the old API.");
      return;
    }
    for (let step = 2; step < labels.length; step += 1) {
      show(...labels.map((_, at) => (at < step ? "done" : at === step ? "running" : "pending")));
      await agent.useTool("deploy", labels[step]!, 3 * second, "Done");
    }
    show(...labels.map(() => "done" as const));
    agent.spend(0.9);
    await agent.say("Billing now reads from the new API. All 48,210 invoices are there.");
    agent.setStatus("done");
  };
};

const copyInvoices = async (start: StartAgent) => {
  const agent = start({
    id: "copy",
    parentId: "billing",
    name: "Data agent",
    title: "Copy the invoice table",
  });
  await agent.useTool("copy_rows", "rows: all", 5 * second, "Closed after 31,000 rows", "failed");
  await agent.say("The connection closed, so I go on in batches of 5,000 rows.");
  await agent.useTool("copy_rows", "from row 31,001", 5 * second, "17,210 rows");
  agent.spend(0.35);
  agent.setStatus("done");
};

const compareTotals = async (start: StartAgent, copied: Promise<boolean>) => {
  const agent = start({
    id: "compare",
    parentId: "billing",
    name: "Test agent",
    title: "Compare the totals",
  });
  agent.setStatus("waiting");
  if (!(await copied)) {
    agent.setStatus("canceled");
    return;
  }
  agent.setStatus("running");
  await agent.useTool("compare_totals", "months: 14", 5 * second, "All 14 months match");
  agent.spend(0.12);
  agent.setStatus("done");
};

const fixUploads = async (start: StartAgent): Promise<Continue> => {
  const agent = start({
    id: "uploads",
    name: "Web agent",
    title: "Fix the endless upload retry",
    clock: pastClock(Date.now() - 6 * minute),
  });
  const labels = ["Find the cause", "Limit the retries", "Push the branch"];
  agent.prompt("Uploads retry forever when the server is down. Fix that.");
  agent.plan(1, labels, ["running"]);
  await agent.useTool("read_file", "src/upload.ts", minute, "The loop never ends");
  await agent.say("The loop has no limit and no pause. I can add both.");
  agent.plan(1, labels, ["done", "running"]);
  agent.spend(0.31);
  const { answered } = agent.ask({
    kind: "question",
    id: "attempts",
    title: "How often should a failed upload try again?",
    options: [
      { value: "3", label: "3 times", description: "Gives up after about 1 second" },
      { value: "5", label: "5 times", description: "Gives up after about 6 seconds" },
    ],
    other: true,
  });
  agent.goLive();

  return async () => {
    const answer = await answered;
    const chosen = answer.kind === "question" ? (answer.other ?? answer.values[0]) : undefined;
    const attempts = Math.max(1, Number.parseInt(chosen ?? "3", 10) || 3);
    agent.changeFile("src/upload.ts", oldRetry, `const attempts = ${attempts};\n\n${newRetry}`);
    await agent.useTool("run_tests", "upload", 4 * second, "24 tests passed");
    agent.plan(1, labels, ["done", "done", "running"]);
    const push = agent.ask({
      kind: "approval",
      id: "push",
      title: "Push the branch fix/upload-retry",
      description: "It changes one file and no other branch.",
      effect: "change",
    });
    const isPushed = isApproved(await push.answered);
    agent.plan(1, labels, ["done", "done", isPushed ? "done" : "skipped"]);
    await agent.say(
      isPushed
        ? "The branch is pushed, and it is ready for review."
        : "I did not push. The change stays on this machine.",
    );
    agent.setStatus("done");
  };
};

const updatePrices = async (start: StartAgent): Promise<Continue> => {
  const agent = start({
    id: "prices",
    name: "Catalog agent",
    title: "Update the price list",
    clock: pastClock(Date.now() - 2 * minute),
  });
  const labels = ["Read the new prices", "Check them against the old ones", "Save the list"];
  agent.prompt("Update the price list from the new sheet.");
  agent.plan(1, labels, ["running"]);
  agent.goLive();

  return async () => {
    await agent.useTool("read_sheet", "prices", 20 * second, "1,204 prices");
    agent.plan(1, labels, ["done", "running"]);
    await agent.say("Three prices rose by more than half. I check them against the last order.");
    await agent.useTool("compare_prices", "limit: 50%", 25 * second, "All three are right");
    agent.plan(1, labels, ["done", "done", "running"]);
    await agent.useTool("save_prices", "1,204 prices", 5 * second, "Saved");
    agent.plan(1, labels, ["done", "done", "done"]);
    agent.spend(0.27);
    agent.setStatus("done");
  };
};

export interface Connection extends RunPort {
  stop: () => void;
}

export const startSampleAgents = (log: RunLog): Connection => {
  const agents = new Map<string, Agent>();
  let isStopped = false;

  const start: StartAgent = ({ clock = liveClock, ...options }) => {
    const agent = createAgent({ ...options, log, clock });
    agents.set(agent.id, agent);
    return agent;
  };
  const withHelpers = (id: string) =>
    [...agents.values()].filter(
      (agent) => agent.id === id || log.state().runs.get(agent.id)?.parentId === id,
    );
  const runAll = async () => {
    await writeNotes(start);
    await upgradeDates(start);
    const billing = await moveBilling(start);
    const uploads = await fixUploads(start);
    const prices = await updatePrices(start);
    if (isStopped) return;
    for (const go of [billing, uploads, prices]) void finishes(go());
  };
  void finishes(runAll());

  return {
    supports: ["answer", "pause", "resume", "cancel"],
    send: async (command: RunCommand) => {
      if (command.type === "answer")
        agents.get(command.runId)?.answer(command.requestId, command.answer);
      if (command.type === "pause") agents.get(command.runId)?.pause();
      if (command.type === "resume") agents.get(command.runId)?.resume();
      if (command.type === "cancel")
        for (const agent of withHelpers(command.runId))
          if (!isRunEnded(log.state().runs.get(agent.id)!.status)) agent.cancel();
    },
    stop: () => {
      isStopped = true;
      for (const agent of agents.values()) agent.stop();
    },
  };
};
