import type { LoadStatus } from "../../load-state.ts";
import {
  inviteRoles,
  type AccessEntry,
  type AccessRole,
  type AccessTranslate,
  type GeneralAccess,
} from "./entries.ts";
import {
  checkEmails,
  emailKey,
  readEmails,
  uniqueEmails,
  type InviteeCheck,
  type InviteeProblem,
} from "./invitees.ts";

export const canceled = Symbol("canceled");

export type AccessAnswer = void | { error: string } | Promise<void | { error: string }>;

export interface RefusedInvitee {
  email: string;
  message: string;
}

interface InviteResult {
  error?: string;
  problems?: readonly RefusedInvitee[];
}

export type InviteAnswer = void | InviteResult | Promise<void | InviteResult>;

export interface Invitation {
  emails: readonly string[];
  role: string;
}

export interface AccessGiven {
  readonly entries: readonly AccessEntry[];
  readonly roles: readonly AccessRole[];
  readonly ownerRole?: string | undefined;
  readonly defaultRole?: string | undefined;
  readonly domains?: readonly string[] | undefined;
  readonly maxInvites?: number | undefined;
  readonly general?: GeneralAccess | undefined;
  readonly status?: LoadStatus | undefined;
}

export interface Refusal {
  message?: string;
}

export interface EntryState {
  value?: string;
  isRunning?: boolean;
  isLeaving?: boolean;
  refusal?: Refusal;
}

export interface AccessState {
  emails: readonly string[];
  role: string | undefined;
  isSending: boolean;
  isMissing: boolean;
  refused: readonly RefusedInvitee[];
  refusal: Refusal | undefined;
  entries: ReadonlyMap<string | symbol, EntryState>;
}

export type AccessOutcome =
  | { kind: "sent"; count: number }
  | { kind: "removed" | "resent"; name: string }
  | { kind: "partly-sent"; count: number }
  | { kind: "refused"; refusal: Refusal };

export interface AccessStep {
  kind: "set" | "remove" | "resend";
  value?: string;
  name: string;
  send: () => AccessAnswer | typeof canceled;
  onKept?: () => void;
}

export const generalAccess = Symbol("general access");

const settled: EntryState = {};

export const entryState = (state: AccessState, id: string | symbol): EntryState =>
  state.entries.get(id) ?? settled;

export const chosenRole = (state: AccessState, given: AccessGiven): string => {
  const roles = inviteRoles(given.roles, given.ownerRole);
  const wanted = [state.role, given.defaultRole].find((role) =>
    roles.some(({ value }) => value === role),
  );
  return wanted ?? roles.at(-1)?.value ?? "";
};

export const checkInvitation = (state: AccessState, given: AccessGiven): InviteeCheck => {
  if (state.isSending) return { problems: [], outside: [], over: 0 };
  const { problems, outside, over } = checkEmails(state.emails, {
    entries: given.entries,
    domains: given.domains,
    most: given.maxInvites ?? 20,
  });
  const known = new Set(problems.map(({ email }) => email));
  const refused = state.refused
    .filter(({ email }) => !known.has(email))
    .map(({ email, message }): InviteeProblem => ({ email, message, reason: "refused" }));
  return { problems: [...problems, ...refused], outside, over };
};

const isPromise = <T>(answer: T | Promise<T>): answer is Promise<T> =>
  typeof (answer as Promise<T> | undefined)?.then === "function";

const settle = <T>(send: () => T | Promise<T>, finish: (answer: T | "failed") => void) => {
  let answer: T | Promise<T>;
  try {
    answer = send();
  } catch (error) {
    reportError(error);
    finish("failed");
    return false;
  }
  if (!isPromise(answer)) {
    finish(answer);
    return false;
  }
  answer.then(finish, (error: unknown) => {
    reportError(error);
    finish("failed");
  });
  return true;
};

type Answered<T> = T | typeof canceled | "failed";

const refusalIn = (answer: Answered<void | { error?: string }>): Refusal | undefined => {
  if (answer === "failed") return {};
  if (answer === canceled) return undefined;
  return answer?.error === undefined ? undefined : { message: answer.error };
};

export const createAccessSession = (
  onOutcome: (outcome: AccessOutcome) => void,
  startEmails: readonly string[] = [],
) => {
  const listeners = new Set<() => void>();
  const waiting = new Map<string | symbol, AccessStep>();
  let given: AccessGiven = { entries: [], roles: [] };
  let state: AccessState = {
    emails: uniqueEmails(startEmails),
    role: undefined,
    isSending: false,
    isMissing: false,
    refused: [],
    refusal: undefined,
    entries: new Map(),
  };

  const set = (next: Partial<AccessState>) => {
    state = { ...state, ...next };
    for (const listener of listeners) listener();
  };

  const setEntry = (id: string | symbol, next: EntryState | undefined) => {
    const entries = new Map(state.entries);
    if (next) entries.set(id, next);
    else entries.delete(id);
    set({ entries });
  };

  const setEmails = (emails: readonly string[]) => {
    const kept = new Set(emails.map(emailKey));
    set({
      emails: uniqueEmails(emails),
      isMissing: false,
      refusal: undefined,
      refused: state.refused.filter(({ email }) => kept.has(emailKey(email))),
    });
  };

  const finish = (
    id: string | symbol,
    step: AccessStep,
    answer: Answered<void | { error: string }>,
  ) => {
    const next = waiting.get(id);
    waiting.delete(id);
    const refusal = refusalIn(answer);
    if (refusal || answer === canceled) step.onKept?.();
    if (!refusal && answer !== canceled && step.kind !== "set")
      onOutcome({ kind: step.kind === "remove" ? "removed" : "resent", name: step.name });
    if (refusal && (!next || step.kind === "resend")) onOutcome({ kind: "refused", refusal });
    if (next) return run(id, next);
    setEntry(id, refusal && { refusal });
  };

  const run = (id: string | symbol, step: AccessStep) => {
    const shown: EntryState = {
      isRunning: true,
      isLeaving: step.kind === "remove",
      ...(step.value !== undefined && { value: step.value }),
    };
    const isWaiting = settle(step.send, (answer) => finish(id, step, answer));
    if (isWaiting) setEntry(id, shown);
  };

  const finishInvite = (sent: readonly string[], answer: Answered<void | InviteResult>) => {
    if (answer === canceled) return set({ isSending: false });
    const problems = (answer !== "failed" && answer?.problems) || [];
    const byKey = new Map(problems.map((problem) => [emailKey(problem.email), problem]));
    const left = sent.filter((email) => byKey.has(emailKey(email)));
    const unknown = left.length < byKey.size && problems.find(({ email }) => !left.includes(email));
    const refusal =
      refusalIn(answer) ??
      (unknown ? { message: `${unknown.email}: ${unknown.message}` } : undefined);
    if (refusal) {
      set({ isSending: false, refusal });
      onOutcome({ kind: "refused", refusal });
      return;
    }
    set({
      isSending: false,
      emails: left,
      refused: left.map((email) => ({ email, message: byKey.get(emailKey(email))!.message })),
    });
    onOutcome(
      left.length > 0
        ? { kind: "partly-sent", count: left.length }
        : { kind: "sent", count: sent.length },
    );
  };

  return {
    read: () => state,
    given: () => given,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    follow: (next: AccessGiven) => {
      given = next;
    },
    keepOnly: (ids: readonly string[]) => {
      const kept = new Set<string | symbol>([...ids, generalAccess]);
      const entries = [...state.entries].filter(([id, { isRunning }]) => isRunning || kept.has(id));
      if (entries.length < state.entries.size) set({ entries: new Map(entries) });
    },
    setEmails,
    write: (tags: readonly string[]) => {
      const { emails } = state;
      const isAdded = emails.every((email, index) => tags[index] === email);
      setEmails(isAdded ? [...emails, ...readEmails(tags.slice(emails.length).join(", "))] : tags);
    },
    setRole: (role: string) => set({ role }),
    change: (id: string | symbol, step: AccessStep) => {
      const { isRunning, isLeaving } = entryState(state, id);
      if (isLeaving || (isRunning && step.kind === "resend")) return;
      if (!isRunning) return run(id, step);
      waiting.set(id, step);
      setEntry(id, {
        isRunning: true,
        isLeaving: step.kind === "remove",
        ...(step.value !== undefined && { value: step.value }),
      });
    },
    invite: (send: (invitation: Invitation) => InviteAnswer | typeof canceled) => {
      if (state.isSending) return "busy";
      const { emails } = state;
      if (emails.length === 0) {
        set({ isMissing: true });
        return "missing";
      }
      const { problems, over } = checkInvitation(state, given);
      if (over > 0 || problems.some(({ reason }) => reason !== "refused")) return "blocked";
      set({ refusal: undefined, refused: [] });
      const role = chosenRole(state, given);
      const isWaiting = settle<void | InviteResult | typeof canceled>(
        () => send({ emails, role }),
        (answer) => finishInvite(emails, answer),
      );
      if (isWaiting) set({ isSending: true });
      return "sending";
    },
  };
};

export type AccessSession = ReturnType<typeof createAccessSession>;

export const refusalText = ({ message }: Refusal, t: AccessTranslate) =>
  message ?? t("accessList.notSaved");

export const outcomeText = (outcome: AccessOutcome, t: AccessTranslate) => {
  switch (outcome.kind) {
    case "sent":
      return t("accessList.sent", { count: outcome.count });
    case "partly-sent":
      return t("accessList.notSent", { count: outcome.count });
    case "removed":
      return t("accessList.removed", { name: outcome.name });
    case "resent":
      return t("accessList.resent", { name: outcome.name });
    case "refused":
      return refusalText(outcome.refusal, t);
  }
};

export const isUrgentOutcome = ({ kind }: AccessOutcome) =>
  kind === "refused" || kind === "partly-sent";
