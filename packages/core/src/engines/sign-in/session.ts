import type { ChangeDetails } from "../../change.ts";
import { changeFrom } from "../../controls.ts";
import {
  canAutofillPasskeys,
  canUsePasskeys,
  getPasskey,
  passkeyProblem,
  type PasskeyProblem,
} from "./passkey.ts";

export const signInSteps = ["start", "password", "code"] as const;

export type SignInStep = (typeof signInSteps)[number];

export type SignInMethod = "password" | "code" | "passkey";

export type SignInField = "email" | "password" | "code";

export type SignInAnswer =
  | { status: "done" }
  | {
      status: "next";
      step: Exclude<SignInStep, "start">;
      sentTo?: string;
      resendAfter?: number;
      length?: number;
      methods?: readonly SignInMethod[];
    }
  | { status: "failed"; message?: string; field?: SignInField; retryAfter?: number };

export interface SignInContext {
  signal: AbortSignal;
  remember: boolean;
}

type Reply<T> = T | Promise<T>;

export interface SignInPasskey {
  options: (
    email: string | undefined,
    context: SignInContext,
  ) => Reply<PublicKeyCredentialRequestOptionsJSON>;
  verify: (credential: AuthenticationResponseJSON, context: SignInContext) => Reply<SignInAnswer>;
}

export interface SignInHandlers {
  onEmail?: ((email: string, context: SignInContext) => Reply<SignInAnswer>) | undefined;
  onPassword?:
    | ((entry: { email: string; password: string }, context: SignInContext) => Reply<SignInAnswer>)
    | undefined;
  onSendCode?: ((email: string, context: SignInContext) => Reply<SignInAnswer>) | undefined;
  onCode?:
    | ((entry: { email: string; code: string }, context: SignInContext) => Reply<SignInAnswer>)
    | undefined;
  passkey?: SignInPasskey | undefined;
  onProvider?: ((id: string, context: SignInContext) => Reply<SignInAnswer | void>) | undefined;
  onDone?: (() => void) | undefined;
}

export interface SignInOptions extends SignInHandlers {
  step?: SignInStep | undefined;
  onStepChange?:
    | ((step: SignInStep, details: ChangeDetails<"answer" | "back-press">) => void)
    | undefined;
  disabled?: boolean | undefined;
}

export interface SignInStart {
  step?: SignInStep | undefined;
  email?: string | undefined;
  answer?: SignInAnswer | undefined;
}

export interface SignInEntry {
  email?: string;
  password?: string;
  code?: string;
  remember?: boolean;
}

export type SignInWork = "email" | "password" | "send" | "code" | "passkey" | "provider";

export interface SignInProblem {
  kind: "refused" | "too-many" | "offline" | "failed";
  work: SignInWork;
  message?: string | undefined;
  field?: SignInField | undefined;
}

export interface SignInState {
  step: SignInStep;
  status: "idle" | "running" | "failed" | "done";
  email: string;
  running?: SignInWork | undefined;
  provider?: string | undefined;
  methods?: readonly SignInMethod[] | undefined;
  sentTo?: string | undefined;
  codeLength?: number | undefined;
  problem?: SignInProblem | undefined;
  unused?: Exclude<PasskeyProblem, "failed"> | undefined;
  retryIn?: number | undefined;
  resendIn?: number | undefined;
  attempt: number;
  codes: number;
  isReady: boolean;
  hasPasskeys: boolean;
}

type Unused = { status: "unused"; problem: Exclude<PasskeyProblem, "failed"> };

const second = 1000;

const workOf = (step: SignInStep, { onEmail, onPassword }: SignInHandlers): SignInWork => {
  if (step !== "start") return step;
  return onPassword && !onEmail ? "password" : "email";
};

const quiet = {
  running: undefined,
  provider: undefined,
  problem: undefined,
  unused: undefined,
} as const;

const secondsTo = (time: number | undefined) => {
  const left = time === undefined ? 0 : Math.ceil((time - Date.now()) / second);
  return left > 0 ? left : undefined;
};

const forgotten = { methods: undefined, sentTo: undefined, codeLength: undefined } as const;

export type SignInSession = ReturnType<typeof createSignInSession>;

export function createSignInSession(
  options: SignInOptions,
  { step = "start", email = "", answer: first }: SignInStart = {},
) {
  const listeners = new Set<() => void>();
  let state: SignInState = {
    step,
    status: "idle",
    email,
    attempt: 0,
    codes: 0,
    isReady: false,
    hasPasskeys: false,
  };
  let isConnected = false;
  let remember = false;
  let readEntry: (() => SignInEntry) | undefined;
  let retryAt: number | undefined;
  let resendAt: number | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running: AbortController | undefined;
  let offered: AbortController | undefined;

  const update = (change: Partial<SignInState>) => {
    state = { ...state, ...change };
    for (const listener of listeners) listener();
  };

  const tick = () => {
    clearTimeout(timer);
    if (!isConnected) return;
    const retryIn = secondsTo(retryAt);
    const resendIn = secondsTo(resendAt);
    if (retryIn !== state.retryIn || resendIn !== state.resendIn) update({ retryIn, resendIn });
    if (retryIn || resendIn) timer = setTimeout(tick, second);
  };

  const settle = (change: Partial<SignInState>, retryIn?: number, resendIn?: number) => {
    const now = Date.now();
    retryAt = retryIn && now + retryIn * second;
    resendAt = resendIn && now + resendIn * second;
    update({ ...quiet, ...change, retryIn, resendIn });
    tick();
  };

  const move = (next: SignInStep, reason: "answer" | "back-press", event?: Event) => {
    if (next === state.step) return true;
    const details = changeFrom(reason, event);
    options.onStepChange?.(next, details);
    if (details.canceled) return false;
    if (options.step === undefined) update({ step: next });
    return true;
  };

  const waiting = () => (state.retryIn ? state.problem : undefined);

  const fail = (problem: SignInProblem, retryAfter?: number) => {
    const isWrongCode = problem.kind === "refused" && problem.work === "code";
    const codes = isWrongCode ? state.codes + 1 : state.codes;
    const attempt = state.attempt + 1;
    settle({ status: "failed", problem, attempt, codes }, retryAfter, state.resendIn);
  };

  const take = (answer: SignInAnswer | Unused | void, work: SignInWork) => {
    if (!answer) return update({ ...quiet, problem: waiting(), status: "idle" });
    if (answer.status === "unused")
      return update({
        ...quiet,
        status: "idle",
        problem: waiting(),
        unused: answer.problem,
        attempt: state.attempt + 1,
      });
    if (answer.status === "failed") {
      const { message, retryAfter } = answer;
      const kind = retryAfter ? "too-many" : "refused";
      const field = answer.field ?? (work === "code" && !retryAfter ? "code" : undefined);
      return fail({ kind, work, message, field }, retryAfter);
    }
    if (answer.status === "done") {
      stopOffer();
      update({ ...quiet, status: "done" });
      return options.onDone?.();
    }
    const { sentTo, length: codeLength, methods, resendAfter } = answer;
    if (!move(answer.step, "answer")) return update({ ...quiet, status: "idle" });
    stopOffer();
    const codes = answer.step === "code" ? state.codes + 1 : state.codes;
    settle({ status: "idle", sentTo, codeLength, methods, codes }, undefined, resendAfter);
  };

  const isFree = () => !running && state.status !== "done" && !options.disabled;

  const run = async (
    work: SignInWork,
    call: (context: SignInContext) => Reply<SignInAnswer | Unused | void>,
    provider?: string,
  ) => {
    if (navigator.onLine === false) return fail({ kind: "offline", work });
    const mine = new AbortController();
    running = mine;
    update({ ...quiet, problem: waiting(), status: "running", running: work, provider });
    let answer: SignInAnswer | Unused | void;
    try {
      answer = await call({ signal: mine.signal, remember });
    } catch (error) {
      if (running !== mine) return;
      running = undefined;
      reportError(error);
      fail({ kind: "failed", work });
      return;
    }
    if (running !== mine) return;
    running = undefined;
    try {
      take(answer, work);
    } catch (error) {
      reportError(error);
      if (state.status === "running") update({ ...quiet, status: "idle" });
    }
  };

  const stopOffer = () => {
    offered?.abort();
    offered = undefined;
  };

  const verify = async (
    context: SignInContext,
    find: () => Promise<AuthenticationResponseJSON>,
  ): Promise<SignInAnswer | Unused> => {
    let credential: AuthenticationResponseJSON;
    try {
      credential = await find();
    } catch (error) {
      const problem = passkeyProblem(error);
      if (problem === "failed") throw error;
      return { status: "unused", problem };
    }
    context.signal.throwIfAborted();
    return options.passkey!.verify(credential, context);
  };

  const offerPasskeys = async () => {
    const { passkey, onEmail, onPassword, onSendCode } = options;
    const hasEmail = onEmail ?? onPassword ?? onSendCode;
    if (!isConnected || !passkey || !hasEmail || offered) return;
    if (state.step !== "start" || state.status === "done") return;
    const mine = new AbortController();
    const { signal } = mine;
    offered = mine;
    try {
      if (!(await canAutofillPasskeys()) || signal.aborted) return;
      const request = await passkey.options(undefined, { signal, remember: false });
      signal.throwIfAborted();
      const credential = await getPasskey(request, { mediation: "conditional", signal });
      if (signal.aborted || options.disabled) return;
      offered = undefined;
      running?.abort();
      running = undefined;
      remember = readEntry?.().remember ?? remember;
      await run("passkey", (context) => verify(context, () => Promise.resolve(credential)));
      void offerPasskeys();
    } catch (error) {
      if (!signal.aborted && passkeyProblem(error) === "failed") reportError(error);
    } finally {
      if (offered === mine) offered = undefined;
    }
  };

  const enter = (entry: SignInEntry) => {
    remember = entry.remember ?? remember;
    if (state.step === "start" && entry.email !== undefined) update({ email: entry.email.trim() });
  };

  const sendCode = (entry: SignInEntry = {}) => {
    if (!isFree() || (state.step === "code" && state.resendIn)) return;
    enter(entry);
    void run("send", (context) => options.onSendCode!(state.email, context));
  };

  if (first && first.status !== "done") {
    const { status } = first;
    state =
      status === "next"
        ? {
            ...state,
            step: first.step,
            sentTo: first.sentTo,
            codeLength: first.length,
            methods: first.methods,
            resendIn: first.resendAfter,
          }
        : {
            ...state,
            status,
            problem: {
              kind: first.retryAfter ? "too-many" : "refused",
              work: workOf(step, options),
              message: first.message,
              field: first.field ?? (step === "code" && !first.retryAfter ? "code" : undefined),
            },
            retryIn: first.retryAfter,
          };
  }

  return {
    read: () => state,
    setOptions: (next: SignInOptions) => {
      options = next;
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    submit: (entry: SignInEntry) => {
      if (!isFree()) return;
      if (state.retryIn) return update({ unused: undefined, attempt: state.attempt + 1 });
      const { onEmail, onPassword, onCode } = options;
      const { password = "", code = "" } = entry;
      if (state.step === "start" && !onEmail && !onPassword) return sendCode(entry);
      enter(entry);
      const { email: address } = state;
      if (state.step === "code")
        void run("code", (context) =>
          onCode!({ email: address, code: code.replaceAll(/[\s-]/g, "") }, context),
        );
      else if (state.step === "start" && onEmail)
        void run("email", (context) => onEmail(address, context));
      else void run("password", (context) => onPassword!({ email: address, password }, context));
    },
    sendCode,
    askPasskey: async (entry: SignInEntry = {}) => {
      if (!isFree()) return;
      enter(entry);
      stopOffer();
      await run("passkey", async (context) => {
        const request = await options.passkey!.options(state.email || undefined, context);
        return verify(context, () => getPasskey(request, { signal: context.signal }));
      });
      void offerPasskeys();
    },
    askProvider: (id: string, entry: SignInEntry = {}) => {
      if (!isFree()) return;
      enter(entry);
      void run("provider", (context) => options.onProvider!(id, context), id);
    },
    back: (event?: Event) => {
      if (!move("start", "back-press", event)) return;
      running?.abort();
      running = undefined;
      remember = false;
      settle({ status: "idle", ...forgotten });
      void offerPasskeys();
    },
    follow: (next: SignInStep) => {
      if (next === state.step) return;
      running?.abort();
      running = undefined;
      const isStart = next === "start";
      settle({ step: next, status: "idle", ...(isStart && forgotten) }, undefined, state.resendIn);
      if (!isStart) return stopOffer();
      remember = false;
      void offerPasskeys();
    },
    connect: (read: () => SignInEntry) => {
      isConnected = true;
      readEntry = read;
      const { status, problem, retryIn, resendIn } = state;
      const isReady = true;
      settle({ isReady, hasPasskeys: canUsePasskeys(), status, problem }, retryIn, resendIn);
      void offerPasskeys();
      return () => {
        isConnected = false;
        clearTimeout(timer);
        stopOffer();
        if (!running) return;
        running.abort();
        running = undefined;
        update({ ...quiet, status: "idle" });
      };
    },
  };
}
