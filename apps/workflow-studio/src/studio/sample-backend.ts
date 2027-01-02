import type { Backend } from "./backend.ts";
import { answerTo } from "./sample-answers.ts";
import { startOfDay } from "./numbers.ts";
import { finishRun, startRun, triggersFor, type Run, type StepResult, type Ticket } from "./run.ts";
import { onSaved, readSaved } from "./saved.ts";
import { kindOf, type Step, type Workflow } from "./steps.ts";

const second = 1000;

interface SampleTicket extends Ticket {
  isUrgent?: boolean;
  hasNoAddress?: boolean;
}

const tickets: readonly SampleTicket[] = [
  { id: "T-1", from: "Mona Castillo", subject: "Where do I find my invoice?" },
  { id: "T-2", from: "Omar Haddad", subject: "Nobody here can sign in", isUrgent: true },
  { id: "T-3", from: "Yuki Tanaka", subject: "Can I add a second seat?" },
  { id: "T-4", from: "A former customer", subject: "Please delete my data", hasNoAddress: true },
  { id: "T-5", from: "Ada Okafor", subject: "The export has no headers" },
  { id: "T-6", from: "Lena Vogel", subject: "I was charged twice", isUrgent: true },
  { id: "T-7", from: "Tom Reyes", subject: "How do I change the language?" },
  { id: "T-8", from: "Ada Okafor", subject: "The headers are still missing", isReopened: true },
];
const newTickets = tickets.filter(({ isReopened }) => !isReopened);

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    signal.throwIfAborted();
    const stop = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", stop);
      resolve();
    }, ms);
    signal.addEventListener("abort", stop, { once: true });
  });

const resultOf = (step: Step, { ticket, isTest }: Run): StepResult => {
  const { isUrgent = false, hasNoAddress = false } =
    tickets.find(({ subject }) => subject === ticket.subject) ?? {};
  switch (step.kind) {
    case "trigger":
      return { description: `${ticket.from}: ${ticket.subject}` };
    case "check":
      return isUrgent
        ? { output: "yes", description: "Yes. The customer cannot go on." }
        : { output: "no", description: "No. It can wait for a reply." };
    case "write":
      return { description: `Hi ${ticket.from}, thank you for your message. Here is what to do.` };
    case "mail":
      if (hasNoAddress && step.settings["to"] === "The customer")
        throw new Error("This customer has no email address.");
      return {
        description: `${isTest ? "Not sent in a test. It goes" : "Sent"} to ${step.settings["to"]?.toLowerCase()}.`,
      };
    default:
      return {
        description: `${isTest ? "Not posted in a test. It goes to" : "Posted in"} ${step.settings["channel"]}.`,
      };
  }
};

const stepTimes: Record<string, number> = { trigger: 200, check: 900, write: 1400 };

const sampleRuns = async (workflow: Workflow) => {
  const runs: Run[] = [];
  for (let ago = 13; ago >= 0; ago -= 1) {
    const count = 3 + ((ago * 5) % 4);
    const start = startOfDay(ago);
    const length = Math.min(Date.now(), startOfDay(ago - 1)) - start;
    for (let index = 0; index < count; index += 1) {
      let time = start + (length * (index + 1)) / (count + 1);
      const ticket = newTickets[(ago * 3 + index) % newTickets.length]!;
      if (triggersFor(workflow, ticket).length === 0) continue;
      const at = { now: () => time };
      await finishRun(workflow, startRun(ticket, { ...at, id: `past-${ago}-${index}` }), {
        ...at,
        signal: new AbortController().signal,
        runStep: async (step, run) => {
          time += (stepTimes[step.kind] ?? 600) * (2 + (index % 3));
          return resultOf(step, run);
        },
        onChange: (run) => {
          if (run.status !== "running") runs.push(run);
        },
      });
    }
  }
  return runs.toReversed();
};

const sendSampleTickets = (send: (ticket: Ticket) => void) => {
  let count = 0;
  const timer = setInterval(() => {
    send(tickets[count % tickets.length]!);
    count += 1;
  }, 12 * second);
  return () => clearInterval(timer);
};

export const createSampleBackend = ({ sendTickets = sendSampleTickets } = {}): Backend => {
  let live = readSaved().published;
  const active = new Map<string, AbortController>();
  const listeners = new Set<(run: Run) => void>();
  const report = (run: Run) => {
    for (const listener of listeners) listener(run);
  };
  const start = (run: Run, workflow: Workflow) => {
    const stopping = new AbortController();
    active.set(run.id, stopping);
    report(run);
    void finishRun(workflow, run, {
      signal: stopping.signal,
      onChange: report,
      runStep: async (step, current, signal) => {
        await wait(stepTimes[kindOf(step).id] ?? 600, signal);
        return resultOf(step, current);
      },
    }).finally(() => active.delete(run.id));
  };

  return {
    tickets,
    publish: async (workflow) => {
      live = workflow;
    },
    read: async () => ({ published: live, runs: await sampleRuns(live) }),
    onRun: (listener) => {
      listeners.add(listener);
      const stopTickets = sendTickets((ticket) => {
        if (triggersFor(live, ticket).length > 0) start(startRun(ticket), live);
      });
      const stopSaved = onSaved(() => {
        live = readSaved().published;
      });
      return () => {
        listeners.delete(listener);
        stopTickets();
        stopSaved();
        for (const stopping of active.values()) stopping.abort();
      };
    },
    start: async (run, workflow) => start(run, workflow),
    cancel: async (runId) => active.get(runId)?.abort(),
    ask: async function* (question, { runs, signal, changing }) {
      for (const part of answerTo(question, runs, changing).match(/[\s\S]{1,8}/g) ?? []) {
        await wait(20, signal);
        yield part;
      }
    },
  };
};
