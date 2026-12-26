import { keepEqual } from "../../keep-equal.ts";
import type { ChatMessage } from "../../message-parts.ts";
import type { RunLog } from "../runs/index.ts";
import type {
  VoiceSession,
  VoiceSessionState,
  VoiceSessionStatus,
  VoiceTransport,
} from "../voice-session/index.ts";

export interface VoiceConversationOptions {
  transport: VoiceTransport | (() => Promise<VoiceTransport>);
  log: Pick<RunLog, "report" | "state" | "subscribe">;
  runId: string;
  agent?: string | undefined;
  microphone?: string | undefined;
}

export interface VoiceConversationHost {
  root: () => HTMLElement | null;
  toggle: () => HTMLElement | null;
  options: () => VoiceConversationOptions;
  onStatusChange: (status: VoiceSessionStatus) => void;
}

const idle: VoiceSessionState = { status: "idle", muted: false };

const silent: readonly ChatMessage[] = [];

export const isVoiceOpen = ({ status }: VoiceSessionState) =>
  status === "running" || status === "preparing";

export function createVoiceConversation() {
  const listeners = new Set<() => void>();
  let host: VoiceConversationHost | undefined;
  let state = idle;
  let messages = silent;
  let session: VoiceSession | undefined;
  let attempt = 0;
  let hasUntoldEnd = false;
  let unfollow: (() => void) | undefined;

  const tell = () => {
    for (const listener of listeners) listener();
  };

  const change = (next: VoiceSessionState) => {
    const hasNewStatus = next.status !== state.status;
    if (next.status !== "running" && host?.root()?.contains(document.activeElement))
      host.toggle()?.focus();
    state = keepEqual(state, next);
    if (next.status === "done" || next.status === "failed") unfollow?.();
    tell();
    if (hasNewStatus) host?.onStatusChange(next.status);
  };

  const read = (next: readonly ChatMessage[]) => {
    const kept = keepEqual(messages, next);
    if (kept === messages) return;
    messages = kept;
    tell();
  };

  const start = async ({ transport, log, runId, agent, microphone }: VoiceConversationOptions) => {
    const mine = ++attempt;
    change({ status: "preparing", muted: false });
    const engine = await import("../voice-session/index.ts").catch(() => undefined);
    if (mine !== attempt) return;
    if (!engine) return change({ status: "failed", muted: false, problem: "failed" });
    const current = engine.createVoiceSession({
      transport: {
        connect: async (connection) => {
          const loaded = typeof transport === "function" ? await transport() : transport;
          connection.signal.throwIfAborted();
          return loaded.connect(connection);
        },
      },
      log,
      runId,
      microphone,
      ...(agent === undefined ? {} : { agent }),
      onChange: (next) => {
        if (mine === attempt) change(next);
      },
      onLevel: (level) =>
        host
          ?.root()
          ?.style.setProperty("--culmen-voice-session-level", Math.min(1, level * 4).toFixed(2)),
    });
    session = current;
    read(silent);
    unfollow = log.subscribe(() => read(current.messages()));
    await current.start();
  };

  const release = () => {
    attempt += 1;
    const last = session;
    session = undefined;
    unfollow?.();
    return last;
  };

  const end = () => {
    const status = state.status === "running" ? "done" : "idle";
    try {
      release()?.stop();
    } finally {
      change({ status, muted: false });
    }
  };

  return {
    state: () => state,
    messages: () => messages,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    attach: (next: VoiceConversationHost) => {
      host = next;
      if (hasUntoldEnd) next.onStatusChange("idle");
      hasUntoldEnd = false;
      return () => {
        hasUntoldEnd = isVoiceOpen(state);
        const last = release();
        host = undefined;
        state = idle;
        messages = silent;
        tell();
        queueMicrotask(() => last?.stop());
      };
    },
    toggle: () => {
      if (isVoiceOpen(state)) end();
      else if (host) void start(host.options());
    },
    toggleMute: () => session?.mute(!state.muted),
    interrupt: () => session?.interrupt(),
  };
}

export type VoiceConversation = ReturnType<typeof createVoiceConversation>;
