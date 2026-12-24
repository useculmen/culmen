import { expect, test, vi } from "vitest";
import { createRunLog } from "../runs/index.ts";
import { speak } from "./recorded-voice.ts";
import {
  createVoiceSession,
  type HeardMessage,
  type VoiceCall,
  type VoiceEvent,
  type VoiceSessionOptions,
} from "./session.ts";

const setup = (options: Partial<VoiceSessionOptions> = {}) => {
  const log = createRunLog({ now: () => 1 });
  const track = Object.assign(new EventTarget(), { stop: vi.fn(), enabled: true });
  const tracks = [track];
  const microphone = { getTracks: () => tracks, getAudioTracks: () => tracks };
  const cut = vi.fn<(heard: HeardMessage) => void>();
  const close = vi.fn();
  const muteSound = vi.fn();
  let playSignal!: AbortSignal;
  let send!: (event: VoiceEvent) => void;
  let hear!: (levels: readonly number[]) => void;
  const session = createVoiceSession({
    log,
    runId: "r",
    openMicrophone: async () => microphone as unknown as MediaStream,
    play: async (_, onLevels, signal) => {
      hear = onLevels;
      playSignal = signal;
      return { mute: muteSound };
    },
    transport: {
      connect: async ({ onEvent }) => {
        send = onEvent;
        return { sound: {} as MediaStream, cut, close };
      },
    },
    ...options,
  });
  const messages = () =>
    (log.state().runs.get("r")?.messages ?? []).map(({ from, parts: [part] }) => ({
      from,
      ...(part?.type === "text" ? { text: part.text, streaming: part.streaming } : {}),
    }));
  return {
    log,
    session,
    track,
    cut,
    close,
    muteSound,
    playSignal: () => playSignal,
    messages,
    send: (event: VoiceEvent) => send(event),
    hear: (levels: readonly number[]) => hear(levels),
  };
};

const answers = [
  "The table has three empty rows. I can fill them in from the invoice, or leave them for you.",
  "Two of the dates are in the past. Do you want me to move those to next week? I can also ask the team.",
  "Nothing else has changed since yesterday, so the totals still add up. I will wait for your answer.",
  "I found the contract in the shared folder. The last page is not signed. Shall I send a reminder today?",
];

const wordsOf = (text = "") => text.split(/\s+/).filter(Boolean).length;

test("keeps only the words that were heard in 20 interruptions", async () => {
  const { session, send, hear, messages, cut } = setup();
  await session.start();
  const errors: number[] = [];
  for (let turn = 0; turn < 20; turn += 1) {
    const text = answers[turn % answers.length]!;
    const voice = speak(text, turn + 11);
    const frame = Math.round(voice.levels.length * (0.15 + ((turn * 7) % 20) / 25));
    const id = `a${turn}`;
    for (const word of text.match(/\S+\s*/g)!) send({ type: "agent-text", id, delta: word });
    send({ type: "agent-started", id });
    for (let at = 0; at < frame; at += 5) hear(voice.levels.slice(at, Math.min(at + 5, frame)));
    send({ type: "person-started", id: `p${turn}` });
    send({ type: "interrupted" });
    const shown = messages().findLast(({ from }) => from === "assistant")!;
    expect(shown.streaming).toBe(false);
    expect(text.startsWith(shown.text!)).toBe(true);
    expect(cut.mock.lastCall![0]).toEqual({ id, text: shown.text, playedFor: frame * 20 });
    errors.push(Math.abs(wordsOf(shown.text) - voice.wordsAt(frame)));
  }
  expect(errors.filter((error) => error <= 1).length).toBeGreaterThanOrEqual(19);
});

test("puts what a person says before the answer to it, and drops a noise", async () => {
  const { session, send, hear, messages } = setup({ agent: "Helper" });
  await session.start();
  send({ type: "person-started", id: "p1" });
  expect(session.state()).toMatchObject({ status: "running", speaker: "person" });
  send({ type: "person-stopped", id: "p1" });
  send({ type: "agent-text", id: "a1", delta: "Three rows." });
  send({ type: "agent-started", id: "a1" });
  hear(Array(20).fill(0.2));
  send({ type: "person-text", id: "p1", text: "How many rows?", done: true });
  send({ type: "agent-stopped", id: "a1" });
  send({ type: "person-started", id: "p2" });
  send({ type: "person-text", id: "p2", text: " ", done: true });
  expect(messages()).toEqual([
    { from: "user", text: "How many rows?", streaming: false },
    { from: "assistant", text: "Three rows.", streaming: false },
  ]);
});

test("adds nothing more of an answer once it was cut, and silences its sound", async () => {
  const { session, send, hear, messages, muteSound, cut } = setup();
  await session.start();
  send({ type: "agent-text", id: "a", delta: "Three rows are empty. I can fill them in." });
  send({ type: "agent-started", id: "a" });
  hear(Array(60).fill(0.2));
  session.interrupt();
  expect(muteSound).toHaveBeenLastCalledWith(true);
  const [heard] = messages();
  send({ type: "agent-text", id: "a", delta: " Nor this." });
  send({ type: "agent-started", id: "a" });
  hear(Array(60).fill(0.2));
  send({ type: "agent-stopped", id: "a" });
  expect(messages()).toEqual([heard]);
  expect(session.state().speaker).toBeUndefined();
  send({ type: "agent-started", id: "b" });
  expect(muteSound).toHaveBeenLastCalledWith(false);
  expect(cut).toHaveBeenCalledOnce();
});

test("keeps what was heard when the text comes after the cut", async () => {
  const { session, send, hear, messages } = setup();
  await session.start();
  const voice = speak(answers[0]!, 3);
  send({ type: "agent-started", id: "1" });
  hear(voice.levels.slice(0, 150));
  send({ type: "person-started", id: "1" });
  send({ type: "interrupted" });
  send({ type: "agent-text", id: "1", delta: answers[0]! });
  send({ type: "person-text", id: "1", text: "Wait", done: true });
  const [answered, asked] = messages();
  expect(answered).toMatchObject({ from: "assistant", streaming: false });
  expect(Math.abs(wordsOf(answered!.text) - voice.wordsAt(150))).toBeLessThanOrEqual(1);
  expect(asked).toMatchObject({ from: "user", text: "Wait" });
  session.stop();
  expect(messages()).toHaveLength(2);
});

test("closes an answer that the next one overtakes", async () => {
  const { session, send, messages } = setup();
  await session.start();
  send({ type: "agent-text", id: "a", delta: "First." });
  send({ type: "agent-started", id: "a" });
  send({ type: "agent-started", id: "b" });
  send({ type: "agent-text", id: "b", delta: "Second." });
  send({ type: "agent-stopped", id: "b" });
  session.stop();
  expect(messages()).toEqual([
    { from: "assistant", text: "First.", streaming: false },
    { from: "assistant", text: "Second.", streaming: false },
  ]);
});

test("is not misled about the voice by an answer whose text comes late", async () => {
  const text = answers.join(" ");
  const errors = Array.from({ length: 10 }, async (_, seed) => {
    const { session, send, hear, messages } = setup();
    await session.start();
    const first = speak(text, seed + 1);
    send({ type: "agent-text", id: "a", delta: text.slice(0, 30) });
    send({ type: "agent-started", id: "a" });
    hear(first.levels);
    send({ type: "agent-stopped", id: "a" });
    send({ type: "agent-text", id: "a", delta: text.slice(30) });
    const voice = speak(text, seed + 40);
    const frame = Math.round(voice.levels.length * 0.6);
    send({ type: "agent-text", id: "b", delta: text });
    send({ type: "agent-started", id: "b" });
    hear(voice.levels.slice(0, frame));
    send({ type: "interrupted" });
    return Math.abs(wordsOf(messages()[1]!.text) - voice.wordsAt(frame));
  });
  expect(Math.max(...(await Promise.all(errors)))).toBeLessThanOrEqual(2);
});

test("removes a noise without touching what others wrote", async () => {
  const { log, session, send } = setup();
  await session.start();
  send({ type: "person-started", id: "p" });
  send({ type: "person-text", id: "p", text: "", done: true });
  expect(log.events().at(-1)).toMatchObject({ change: { type: "removed" } });
});

test("does not cut an answer that is not playing", async () => {
  const { session, send, cut, messages } = setup();
  await session.start();
  send({ type: "agent-text", id: "a", delta: "First." });
  send({ type: "agent-text", id: "b", delta: "Second." });
  session.interrupt();
  expect(cut).not.toHaveBeenCalled();
  send({ type: "agent-started", id: "a" });
  session.interrupt();
  send({ type: "agent-started", id: "b" });
  send({ type: "agent-stopped", id: "b" });
  expect(cut).toHaveBeenCalledOnce();
  expect(messages()).toEqual([{ from: "assistant", text: "Second.", streaming: false }]);
});

test("still says that the agent speaks after a cough, and while the next answer plays", async () => {
  const { session, send } = setup();
  await session.start();
  send({ type: "agent-started", id: "a" });
  send({ type: "person-started", id: "p" });
  send({ type: "person-stopped", id: "p" });
  expect(session.state().speaker).toBe("agent");
  send({ type: "agent-started", id: "b" });
  send({ type: "agent-stopped", id: "a" });
  expect(session.state().speaker).toBe("agent");
  send({ type: "agent-stopped", id: "b" });
  expect(session.state().speaker).toBeUndefined();
});

test("adds text that comes after the sound", async () => {
  const { session, send, messages } = setup();
  await session.start();
  send({ type: "agent-started", id: "a" });
  send({ type: "agent-stopped", id: "a" });
  send({ type: "agent-text", id: "a", delta: "Three rows" });
  send({ type: "agent-text", id: "a", delta: " are empty." });
  expect(messages()).toEqual([
    { from: "assistant", text: "Three rows are empty.", streaming: false },
  ]);
});

test("leaves no message open when it stops, and keeps the last conversation", async () => {
  const { session, send, messages } = setup();
  for (const text of ["Which inv", "And who"]) {
    await session.start();
    send({ type: "person-started", id: "p1" });
    send({ type: "person-text", id: "p1", text });
    send({ type: "person-started", id: "p2" });
    send({ type: "agent-started", id: "a" });
    send({ type: "agent-stopped", id: "a" });
    session.stop();
  }
  expect(messages()).toEqual([
    { from: "user", text: "Which inv", streaming: false },
    { from: "user", text: "And who", streaming: false },
  ]);
  expect(session.messages()).toHaveLength(1);
});

test("lets go of the microphone when the transport or the log fails", async () => {
  const { session, send, cut, track, close } = setup();
  await session.start();
  send({ type: "agent-started", id: "a" });
  cut.mockImplementation(() => {
    throw new Error("Not sent");
  });
  expect(() => session.stop()).toThrow("Not sent");
  expect(track.stop).toHaveBeenCalledOnce();
  expect(close).toHaveBeenCalledOnce();
  expect(session.state().status).toBe("done");
});

test("keeps a mute from before the microphone opened, and notices when it is unplugged", async () => {
  const { session, track } = setup();
  const starting = session.start();
  session.mute(true);
  await starting;
  expect(track.enabled).toBe(false);
  track.dispatchEvent(new Event("ended"));
  expect(session.state()).toMatchObject({ status: "failed", problem: "missing" });
});

test("mutes the microphone and lets go of everything when it stops", async () => {
  const { session, track, close, playSignal, send, messages } = setup();
  await session.start();
  session.mute(true);
  expect(track.enabled).toBe(false);
  expect(session.state().muted).toBe(true);
  session.stop();
  expect(session.state()).toEqual({ status: "done", muted: false });
  for (const end of [track.stop, close]) expect(end).toHaveBeenCalledOnce();
  expect(playSignal().aborted).toBe(true);
  send({ type: "person-started", id: "late" });
  expect(messages()).toEqual([]);
});

test("lets go of a microphone that opens after the person stopped", async () => {
  const opened = Promise.withResolvers<MediaStream>();
  const track = { stop: vi.fn() };
  const { session } = setup({ openMicrophone: () => opened.promise });
  const starting = session.start();
  session.stop();
  opened.resolve({ getTracks: () => [track] } as unknown as MediaStream);
  await starting;
  expect(track.stop).toHaveBeenCalledOnce();
  expect(session.state().status).toBe("done");
});

test("closes a call that connects after the person stopped", async () => {
  const { promise, resolve } = Promise.withResolvers<VoiceCall>();
  const play = vi.fn<NonNullable<VoiceSessionOptions["play"]>>();
  const connect = vi.fn(() => promise);
  const { session, close, cut } = setup({ play, transport: { connect } });
  const started = session.start();
  await vi.waitFor(() => expect(connect).toHaveBeenCalled());
  session.stop();
  expect(close).not.toHaveBeenCalled();
  resolve({ sound: {} as MediaStream, cut, close });
  await started;
  expect(close).toHaveBeenCalledOnce();
  expect(play).not.toHaveBeenCalled();
});

test("says why it could not start, and that a connection was lost", async () => {
  const refused = setup({
    openMicrophone: async () => {
      throw new DOMException("No", "NotAllowedError");
    },
  });
  await refused.session.start();
  expect(refused.session.state()).toMatchObject({ status: "failed", problem: "denied" });
  const lost = setup();
  await lost.session.start();
  lost.send({ type: "closed", error: new Error("Gone") });
  expect(lost.session.state()).toMatchObject({ status: "failed", problem: "failed" });
  await lost.session.start();
  expect(lost.session.state().status).toBe("running");
});
