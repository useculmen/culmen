import type { ChatMessage, MessagePart } from "../../message-parts.ts";
import { openMicrophone as openChosenMicrophone } from "../../microphones.ts";
import type { VoiceProblem } from "../../voice-input.ts";
import type { AgentTool, ToolResult } from "../bridge/offers.ts";
import type { MessageChange, ReportedEvent, RunLog } from "../runs/index.ts";
import { voiceProblem } from "../voice/index.ts";
import { createCaption, type Caption, type TimedWord } from "./caption.ts";
import { playSound, type PlayedSound } from "./sound.ts";

export type VoiceEvent =
  | { type: "person-started"; id: string; at?: number }
  | { type: "person-stopped"; id: string; at?: number }
  | {
      type: "person-text";
      id: string;
      text: string;
      done?: boolean;
      words?: readonly TimedWord[];
    }
  | { type: "agent-text"; id: string; delta: string; words?: readonly TimedWord[] }
  | { type: "agent-started"; id: string }
  | { type: "agent-stopped"; id: string }
  | { type: "tool-call"; id: string; tool: string; input: Record<string, unknown>; after?: string }
  | { type: "interrupted" }
  | { type: "closed"; error?: unknown };

export interface HeardMessage {
  id: string;
  text: string;
  playedFor: number;
}

export interface VoiceCall {
  sound: MediaStream;
  cut: (heard: HeardMessage) => void;
  answer?: (id: string, result: ToolResult) => void;
  close: () => void;
}

export type VoiceTool = Pick<AgentTool, "name" | "description" | "inputSchema">;

export interface VoiceTools {
  current: () => readonly VoiceTool[];
  subscribe: (listener: () => void) => () => void;
}

export interface VoiceConnection {
  microphone: MediaStream;
  signal: AbortSignal;
  onEvent: (event: VoiceEvent) => void;
  tools?: VoiceTools;
}

export interface VoiceTransport {
  connect: (connection: VoiceConnection) => Promise<VoiceCall>;
}

export type VoiceSessionStatus = "idle" | "preparing" | "running" | "done" | "failed";

export interface VoiceSessionState {
  status: VoiceSessionStatus;
  speaker?: "person" | "agent";
  muted: boolean;
  problem?: VoiceProblem;
}

export interface VoiceSessionOptions {
  transport: VoiceTransport;
  log: Pick<RunLog, "report" | "state">;
  runId: string;
  agent?: string;
  onChange?: (state: VoiceSessionState) => void;
  onLevel?: (level: number) => void;
  microphone?: string | undefined;
  openMicrophone?: () => Promise<MediaStream>;
  play?: typeof playSound;
}

export interface VoiceSession {
  start: () => Promise<void>;
  mute: (muted: boolean) => void;
  interrupt: () => void;
  stop: () => void;
  state: () => VoiceSessionState;
  messages: () => readonly ChatMessage[];
}

interface Speech {
  id: string;
  caption: Caption;
  shown: string;
  stage: "queued" | "playing" | "finished" | "cut";
}

interface PersonSpeech {
  id: string;
  text: string;
}

const openVoiceMicrophone = (microphone: string | undefined) => {
  if (!navigator.mediaDevices)
    throw new DOMException("This page cannot use a microphone.", "NotSupportedError");
  return openChosenMicrophone(microphone, {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
  });
};

const runAll = (steps: readonly (() => void)[]) => {
  const errors: unknown[] = [];
  for (const step of steps) {
    try {
      step();
    } catch (error) {
      errors.push(error);
    }
  }
  if (errors.length > 0) throw errors[0];
};

type Side = "user" | "assistant";

const slowestPace = 0.25;

const fastestPace = 0.9;

const partOf = (id: string, text: string, streaming: boolean): MessagePart => ({
  type: "text",
  id,
  text,
  streaming,
});

export function createVoiceSession({
  transport,
  log,
  runId,
  agent,
  onChange,
  onLevel,
  microphone: chosenMicrophone,
  openMicrophone = () => openVoiceMicrophone(chosenMicrophone),
  play = playSound,
}: VoiceSessionOptions): VoiceSession {
  const speeches = new Map<string, Speech>();
  const unfinished = new Map<string, PersonSpeech>();
  const finished = new Set<string>();
  let state: VoiceSessionState = { status: "idle", muted: false };
  let controller = new AbortController();
  let microphone: MediaStream | undefined;
  let call: VoiceCall | undefined;
  let sound: PlayedSound | undefined;
  let isSilenced = false;
  let playing: Speech | undefined;
  let talking: string | undefined;
  let pace: number | undefined;
  let pacedBy: string | undefined;
  let prefix = "";
  let reports = 0;

  const enter = (change: Partial<VoiceSessionState> = {}) => {
    const { speaker: _, ...rest } = state;
    const speaker = playing ? "agent" : talking === undefined ? undefined : "person";
    state = { ...rest, ...change, ...(speaker ? { speaker } : {}) };
    onChange?.(state);
  };

  const report = (change: MessageChange) => {
    reports += 1;
    log.report({
      id: `${prefix}event/${reports}`,
      runId,
      type: "message",
      change,
    } satisfies ReportedEvent);
  };

  const messagesOf = () => log.state().runs.get(runId)?.messages ?? [];

  const idOf = (from: Side, spokenId: string) => `${prefix}${from}/${spokenId}`;

  const show = (from: Side, spokenId: string, text: string, streaming: boolean) => {
    const id = idOf(from, spokenId);
    const part = partOf(id, text, streaming);
    if (messagesOf().some((message) => message.id === id))
      return report({ type: "part", messageId: id, part });
    const author = from === "assistant" && agent ? { author: agent } : {};
    return report({ type: "message", message: { id, from, ...author, parts: [part] } });
  };

  const remove = (from: Side, spokenId: string) => {
    const messageId = idOf(from, spokenId);
    if (messagesOf().some(({ id }) => id === messageId)) report({ type: "removed", messageId });
  };

  const learnPace = ({ id, caption }: Speech) => {
    const next = caption.pace();
    if (next === undefined) return;
    const isLikely =
      pace === undefined || pacedBy === id
        ? next > slowestPace && next < fastestPace
        : Math.abs(Math.log(next / pace)) < 0.3;
    if (!isLikely) return;
    pace = next;
    pacedBy = id;
  };

  const speechOf = (id: string) => {
    const known = speeches.get(id);
    if (known) return known;
    const speech: Speech = { id, caption: createCaption(() => pace), shown: "", stage: "queued" };
    speeches.set(id, speech);
    return speech;
  };

  const follow = (speech: Speech) => {
    const heard = speech.caption.heard();
    if (heard.length <= speech.shown.length || !heard.startsWith(speech.shown)) return;
    const id = idOf("assistant", speech.id);
    const delta = heard.slice(speech.shown.length);
    speech.shown = heard;
    report({ type: "delta", messageId: id, partId: id, delta });
  };

  const write = (speech: Speech) => {
    const text = speech.caption.heard().trimEnd();
    speech.shown = text;
    show("assistant", speech.id, text, false);
  };

  const finish = (speech: Speech) => {
    speech.caption.finish();
    speech.stage = "finished";
    learnPace(speech);
    if (playing === speech) playing = undefined;
    write(speech);
  };

  const silence = (silent: boolean) => {
    isSilenced = silent;
    sound?.mute(silent);
  };

  const cut = () => {
    const speech = playing;
    if (!speech) return;
    playing = undefined;
    speech.stage = "cut";
    learnPace(speech);
    const text = speech.caption.heard().trimEnd();
    runAll([
      () => silence(true),
      () => call?.cut({ id: speech.id, text, playedFor: speech.caption.playedFor() }),
      () => {
        if (speech.caption.playedFor() > 0) write(speech);
        else remove("assistant", speech.id);
      },
      () => enter(),
    ]);
  };

  const leave = (change: Partial<VoiceSessionState>) => {
    const last = { call, microphone };
    runAll([
      cut,
      () => controller.abort(),
      () => last.call?.close(),
      () => {
        for (const track of last.microphone?.getTracks() ?? []) track.stop();
      },
      () => onLevel?.(0),
      ...Array.from(speeches.values(), ({ id, shown }) => () => {
        if (!shown.trim()) remove("assistant", id);
      }),
      ...Array.from(unfinished.values(), ({ id, text }) => () => {
        if (text) show("user", id, text, false);
        else remove("user", id);
      }),
      () => {
        talking = undefined;
        sound = undefined;
        call = undefined;
        microphone = undefined;
        state = { status: "idle", muted: false, ...change };
        onChange?.(state);
      },
    ]);
  };

  const receive = (event: VoiceEvent) => {
    switch (event.type) {
      case "person-started": {
        talking = event.id;
        if (finished.has(event.id)) return enter();
        const { text } = unfinished.get(event.id) ?? { text: "" };
        unfinished.set(event.id, { id: event.id, text });
        show("user", event.id, text, true);
        return enter();
      }
      case "person-stopped":
        if (talking === event.id) talking = undefined;
        return enter();
      case "person-text": {
        const text = event.text.trim();
        if (event.done) {
          unfinished.delete(event.id);
          finished.add(event.id);
        } else unfinished.set(event.id, { id: event.id, text });
        if (event.done && !text) return remove("user", event.id);
        return show("user", event.id, text, !event.done);
      }
      case "agent-text": {
        const speech = speechOf(event.id);
        speech.caption.write(event.delta, event.words);
        if (speech.stage === "finished") {
          learnPace(speech);
          write(speech);
        } else if (speech.stage === "cut") {
          const heard = speech.caption.heard().trimEnd();
          if (heard.length > speech.shown.length && speech.caption.playedFor() > 0) write(speech);
        }
        return;
      }
      case "agent-started": {
        const speech = speechOf(event.id);
        if (speech.stage !== "queued") return;
        if (playing) finish(playing);
        speech.stage = "playing";
        playing = speech;
        silence(false);
        show("assistant", speech.id, "", true);
        return enter();
      }
      case "agent-stopped": {
        const speech = speeches.get(event.id);
        if (speech?.stage !== "playing") return;
        finish(speech);
        return enter();
      }
      case "interrupted":
        return cut();
      case "closed":
        if (event.error === undefined) return leave({ status: "done" });
        return leave({ status: "failed", problem: "failed" });
    }
  };

  const hear = (levels: readonly number[]) => {
    onLevel?.(isSilenced ? 0 : Math.max(0, ...levels));
    if (!playing) return;
    playing.caption.play(levels);
    follow(playing);
  };

  const start = async () => {
    if (state.status === "preparing" || state.status === "running") return;
    controller = new AbortController();
    const { signal } = controller;
    prefix = `voice/${crypto.randomUUID?.() ?? Date.now()}/`;
    reports = 0;
    speeches.clear();
    unfinished.clear();
    finished.clear();
    pacedBy = undefined;
    isSilenced = false;
    state = { status: "preparing", muted: false };
    onChange?.(state);
    if (signal.aborted) return;
    let opened: MediaStream;
    try {
      opened = await openMicrophone();
    } catch (error) {
      if (!signal.aborted) leave({ status: "failed", problem: voiceProblem(error) });
      return;
    }
    if (signal.aborted) {
      for (const track of opened.getTracks()) track.stop();
      return;
    }
    microphone = opened;
    for (const track of opened.getAudioTracks()) {
      track.enabled = !state.muted;
      track.addEventListener(
        "ended",
        () => {
          if (!signal.aborted) leave({ status: "failed", problem: "missing" });
        },
        { signal },
      );
    }
    try {
      const connected = await transport.connect({
        microphone: opened,
        signal,
        onEvent: (event) => {
          if (!signal.aborted) receive(event);
        },
      });
      if (signal.aborted) return connected.close();
      call = connected;
      const played = await play(
        connected.sound,
        (levels) => {
          if (!signal.aborted) hear(levels);
        },
        signal,
      );
      if (signal.aborted) return;
      sound = played;
      sound.mute(isSilenced);
      enter({ status: "running" });
    } catch {
      if (!signal.aborted) leave({ status: "failed", problem: "failed" });
    }
  };

  return {
    start,
    mute: (muted) => {
      if (state.status !== "preparing" && state.status !== "running") return;
      for (const track of microphone?.getAudioTracks() ?? []) track.enabled = !muted;
      enter({ muted });
    },
    interrupt: cut,
    stop: () => {
      if (state.status === "preparing" || state.status === "running") leave({ status: "done" });
    },
    state: () => state,
    messages: () => (prefix ? messagesOf().filter(({ id }) => id.startsWith(prefix)) : []),
  };
}
