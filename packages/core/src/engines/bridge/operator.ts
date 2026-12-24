import { createChange, definePrimitive } from "@ui-sdk/core";
import { createAgent } from "@ui-sdk/core/agent";
import { changeAs, changedBy, type ChangeOrigin } from "../../change.ts";
import { creditChanges } from "../../change-hooks.ts";
import {
  createStagedChanges,
  type ChangeWrite,
  type ProposedChange,
  type StagedChanges,
  type WriteResult,
} from "../operate/staged.ts";
import type { Actor } from "../runs/events.ts";
import { controlToolNames, controlTools } from "./control-tools.ts";
import { createOffers, type AgentTool, type OfferedAction } from "./offers.ts";
import { createPresence, type OperatorPresence } from "./presence.ts";
import { createTurns } from "./turns.ts";
import { watchControls } from "./watch.ts";

type Bridge = ReturnType<typeof createAgent>;
type Allow = NonNullable<NonNullable<Parameters<typeof createAgent>[0]>["allow"]>;

export type OperatorStep = Parameters<Allow>[0] & { by: Actor };

export interface OperatorOptions {
  allow?: (step: OperatorStep, context: { signal: AbortSignal }) => boolean | Promise<boolean>;
  person?: Actor;
}

export interface OperatorAgent extends Pick<Bridge, "snapshot" | "act" | "query"> {
  tools: () => readonly AgentTool[];
}

export interface Operator {
  agent: (agent: { id: string; name?: string }) => OperatorAgent;
  offer: (actions: Readonly<Record<string, OfferedAction>>) => () => void;
  onOffersChange: (listener: () => void) => () => void;
  changes: StagedChanges;
  presence: OperatorPresence;
  ended: AbortSignal;
  destroy: () => void;
}

interface Call {
  isOver: boolean;
  isPlain?: boolean;
  release?: () => void;
  recorded: ProposedChange[];
}

const waitTime = 50;

const undoable = new Set(["value", "checked", "pressed"]);

const setterOf = (key: string) => `set${key.charAt(0).toUpperCase()}${key.slice(1)}`;

const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

type ActInput = Parameters<Bridge["act"]>[0];

const withRanges = (input: ActInput): ActInput =>
  Array.isArray(input?.steps)
    ? {
        ...input,
        steps: input.steps.map((step) =>
          step?.action === "setValue" &&
          Array.isArray(step.args) &&
          step.args.length === 2 &&
          step.args.every((value) => typeof value === "string")
            ? { ...step, args: [step.args] }
            : step,
        ),
      }
    : input;

const takeTurn = createTurns();

interface ProbeOptions {
  value: number;
  onValueChange: (value: number, details: { source: string }) => void;
}

const probe = definePrimitive({
  name: "agent-probe",
  options: { value: () => undefined, onValueChange: "callback" },
  state: ({ value }: ProbeOptions) => ({ value }),
  api: (context) => {
    const change = createChange(context);
    return { ask: () => change("value", 1, { reason: "imperative" }) };
  },
  slots: () => ({}),
});

let asked: string | undefined;

const { api: caller } = probe({
  id: "agent-probe",
  value: 0,
  onValueChange: (_, details) => {
    asked = details.source;
    (details as { source: string; cancel: () => void }).cancel();
  },
});

const isAgentCalling = () => {
  asked = undefined;
  caller.ask();
  return asked === "agent";
};

let acting: { by: Actor; call: Call } | undefined;
let isRestoring = false;
let agentChanges = 0;

creditChanges((source): ChangeOrigin | undefined => {
  if (!acting && !isRestoring) return undefined;
  if (source !== "agent" && !isAgentCalling()) return undefined;
  return isRestoring ? { source: "programmatic" } : { source: "agent", agentId: acting!.by.id };
});

export function createOperator({
  allow,
  person = { kind: "person", id: "person" },
}: OperatorOptions = {}): Operator {
  const controls = watchControls();
  const presence = createPresence();
  const restorer = createAgent({ allow: () => true });
  const natives = new Map<string, string>();
  const touched = new Set<string>();
  const ended = new AbortController();
  let restoring: ChangeWrite | undefined;

  const nativeOf = (ref: string) => controls.find(natives.get(ref) ?? "");

  const valueOf = async (ref: string, key: string) => {
    const native = nativeOf(ref);
    if (native) return { value: native.read() };
    const found = await restorer.query({ within: ref });
    return "error" in found ? undefined : { value: found[0]?.[key] };
  };

  const restore = async (write: ChangeWrite): Promise<WriteResult> => {
    if (ended.signal.aborted)
      return { status: "rejected", message: "This operator was destroyed." };
    const restored = await offers.restore(write);
    if (restored) return restored;
    const { target, key, value, expected } = write;
    controls.refresh();
    const current = await valueOf(target, key);
    if (!current) return { status: "rejected", message: "This control is no longer on the page." };
    if (!equal(current.value, expected)) return { status: "conflict", current: current.value };
    const native = nativeOf(target);
    restoring = write;
    isRestoring = true;
    try {
      if (native) {
        const message = await changeAs({ source: "programmatic" }, () => native.restore(value));
        native.refresh("programmatic");
        return message === undefined ? { status: "saved" } : { status: "rejected", message };
      }
      const { ok, error } = await restorer.act({
        steps: [{ ref: target, action: setterOf(key), args: [value] }],
      });
      return ok ? { status: "saved" } : { status: "rejected", message: error?.message ?? "" };
    } finally {
      restoring = undefined;
      isRestoring = false;
    }
  };

  const changes = createStagedChanges({
    text: (value, change) => offers.text(value, change),
    write: async (writes) => {
      const release = await takeTurn();
      try {
        const results: WriteResult[] = [];
        for (const write of writes) results.push(await restore(write));
        return results;
      } finally {
        release();
      }
    },
  });

  const offers = createOffers({
    onWrite: () => {
      agentChanges += 1;
    },
    onChange: (change) => {
      agentChanges += 1;
      changes.record([change]);
    },
  });

  const stopRecording = restorer.subscribe((change) => {
    const { id, ref, component, label, key, previous, value, source } = change;
    if (changedBy({ source }) === "agent" && !isRestoring) agentChanges += 1;
    if (!undoable.has(key)) return;
    if (restoring?.target === ref && restoring.key === key && changedBy({ source }) !== "person")
      return;
    const cell = JSON.stringify([ref, key]);
    const who = changedBy({ source });
    const by =
      who === "person"
        ? person
        : who === "agent" && acting
          ? acting.by
          : ({ kind: "app", id: "app" } as const);
    if (by.kind === "agent") touched.add(cell);
    else if (!touched.has(cell)) return;
    if (id.startsWith("native-")) natives.set(ref, id);
    const recorded: ProposedChange = {
      target: ref,
      key,
      label: label ?? component,
      before: previous,
      after: value,
      by,
      ...(by.kind !== "agent" && { batch: by.id }),
    };
    if (by.kind === "agent") {
      acting?.call.recorded.push(recorded);
      setTimeout(controls.refresh);
    }
    changes.record([recorded]);
  });

  const dropUntaken = async ({ recorded }: Call) => {
    for (const change of recorded) {
      const current = await valueOf(change.target, change.key);
      if (current && equal(current.value, change.before))
        changes.record([{ ...change, before: change.after, after: change.before }]);
    }
  };

  const agent: Operator["agent"] = (given) => {
    const by: Actor = { ...given, kind: "agent" };
    const takeCall = createTurns();
    let current: Call | undefined;

    const start = async (call: Call) => {
      const release = await takeTurn();
      if (call.isOver) {
        release();
        return;
      }
      call.release = release;
      ended.signal.throwIfAborted();
      controls.refresh();
      acting = { by, call };
    };

    const pause = (call: Call) => {
      if (acting?.call === call) acting = undefined;
      call.release?.();
      delete call.release;
    };

    const bridge = createAgent({
      allow: async (step, context) => {
        const call = current!;
        if (call.isPlain && step.confirm)
          throw new Error(
            `"${step.confirm}" needs pressConsequential, because the person decides.`,
          );
        if (!allow && step.confirm)
          throw new Error(`Needs a person: "${step.confirm}". Ask them to do it themselves.`);
        presence.show(by, step, call);
        if (!allow) {
          agentChanges += 1;
          return true;
        }
        const shown = controls.confirmed(step.confirm ?? "");
        pause(call);
        const { promise: aborted, resolve } = Promise.withResolvers<boolean>();
        context.signal.addEventListener("abort", () => resolve(false), { once: true });
        const changesBefore = agentChanges;
        const waiting = setTimeout(() => presence.setStatus(by.id, "waiting", call), waitTime);
        let answer = false;
        try {
          answer = await Promise.race([allow({ ...step, by }, context), aborted]);
        } finally {
          clearTimeout(waiting);
          presence.setStatus(by.id, "running", call);
          if (!call.isOver && !context.signal.aborted) await start(call);
        }
        if (!answer) return false;
        const now = shown();
        if (!now.isSame)
          throw new Error("The control changed while the person decided. Look again.");
        if (!now.isSameForm && agentChanges !== changesBefore)
          throw new Error("Another agent changed this form while the person decided. Look again.");
        agentChanges += 1;
        return true;
      },
    });

    const inCall = async <T>(run: (call: Call) => Promise<T>, isPlain = false) => {
      const end = await takeCall();
      const call: Call = { isOver: false, isPlain, recorded: [] };
      try {
        ended.signal.throwIfAborted();
        current = call;
        await start(call);
        return await run(call);
      } finally {
        call.isOver = true;
        pause(call);
        presence.leave(by.id, call);
        end();
      }
    };

    const act = (input: ActInput, signal?: AbortSignal, isPlain?: boolean) =>
      inCall(async (call) => {
        const result = await bridge.act(withRanges(input), {
          signal: signal ? AbortSignal.any([signal, ended.signal]) : ended.signal,
        });
        if (!result.ok && acting?.call === call) await dropUntaken(call);
        return result;
      }, isPlain);

    const page: Pick<Bridge, "snapshot" | "act" | "query"> = {
      snapshot: () => {
        ended.signal.throwIfAborted();
        controls.refresh();
        return bridge.snapshot();
      },
      act: (input, { signal } = {}) => act(input, signal),
      query: (input) => inCall(() => bridge.query(input)),
    };

    const onControls = controlTools(page, (steps, { signal, plain }) =>
      act({ steps }, signal, plain),
    );

    const askFor = async (
      name: string,
      { spec }: OfferedAction,
      input: object,
      signal: AbortSignal,
    ) => {
      if (spec.effect === "read") return;
      const confirm = spec.effect === "consequential" ? spec.summary : undefined;
      if (!allow) {
        if (confirm === undefined) return;
        throw new Error(`Needs a person: "${confirm}". Ask them to do it themselves.`);
      }
      const { promise: aborted, reject } = Promise.withResolvers<never>();
      const stop = () => reject(signal.reason);
      signal.addEventListener("abort", stop, { once: true });
      const changesBefore = agentChanges;
      const step = { ref: name, component: "app", action: name, args: [input], by };
      try {
        const answer = await Promise.race([
          allow(confirm === undefined ? step : { ...step, confirm }, { signal }),
          aborted,
        ]);
        if (!answer) throw new Error("The person refused. Do not look for another way.");
        if (confirm !== undefined && agentChanges !== changesBefore)
          throw new Error("An agent changed the page while the person decided. Look again.");
      } finally {
        signal.removeEventListener("abort", stop);
      }
    };

    return {
      ...page,
      tools: () => [...offers.tools(by, askFor, ended.signal), ...onControls],
    };
  };

  return {
    agent,
    offer: (actions) => {
      const taken = controlToolNames.find((name) => Object.hasOwn(actions, name));
      if (taken) throw new Error(`${taken} is the name of a control tool.`);
      return offers.offer(actions);
    },
    onOffersChange: offers.subscribe,
    changes,
    presence: presence.view,
    ended: ended.signal,
    destroy: () => {
      if (ended.signal.aborted) return;
      ended.abort(new Error("This operator was destroyed."));
      stopRecording();
      controls.stop();
      presence.clear();
    },
  };
}
