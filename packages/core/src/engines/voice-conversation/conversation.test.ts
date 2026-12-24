import { afterEach, expect, test, vi } from "vitest";
import { createRunLog } from "../runs/index.ts";
import type { VoiceSessionStatus, VoiceTransport } from "../voice-session/index.ts";
import { createVoiceConversation, isVoiceOpen } from "./index.ts";

const createMicrophone = () => {
  const track = Object.assign(new EventTarget(), { stop: vi.fn(), enabled: true });
  return { track, stream: { getTracks: () => [track], getAudioTracks: () => [track] } };
};

const setup = (open: () => Promise<unknown>) => {
  const log = createRunLog();
  vi.stubGlobal("navigator", { mediaDevices: { getUserMedia: open } });
  const connect = vi.fn<VoiceTransport["connect"]>(() => new Promise(() => {}));
  const load = vi.fn(async () => ({ connect }));
  const statuses: VoiceSessionStatus[] = [];
  const conversation = createVoiceConversation();
  const attach = () =>
    conversation.attach({
      root: () => null,
      toggle: () => null,
      options: () => ({ transport: load, log, runId: "run" }),
      onStatusChange: (status) => statuses.push(status),
    });
  return { conversation, log, attach, connect, load, statuses };
};

afterEach(() => {
  vi.unstubAllGlobals();
});

test("loads the transport on the first press and says why the microphone failed", async () => {
  const { conversation, attach, load, statuses } = setup(() =>
    Promise.reject(new DOMException("", "NotAllowedError")),
  );
  attach();
  expect(conversation.state()).toEqual({ status: "idle", muted: false });
  conversation.toggle();
  expect(isVoiceOpen(conversation.state())).toBe(true);
  await vi.waitFor(() => expect(conversation.state().status).toBe("failed"));
  expect(conversation.state().problem).toBe("denied");
  expect(load).not.toHaveBeenCalled();
  expect(statuses).toEqual(["preparing", "failed"]);
});

test("a second press stops the wait and lets go of a microphone that opens late", async () => {
  const opened = Promise.withResolvers<unknown>();
  const open = vi.fn(() => opened.promise);
  const { conversation, attach, connect, statuses } = setup(open);
  attach();
  conversation.toggle();
  await vi.waitFor(() => expect(open).toHaveBeenCalledOnce());
  conversation.toggle();
  expect(conversation.state().status).toBe("idle");
  const { stream, track } = createMicrophone();
  opened.resolve(stream);
  await vi.waitFor(() => expect(track.stop).toHaveBeenCalledOnce());
  expect(connect).not.toHaveBeenCalled();
  expect(statuses).toEqual(["preparing", "idle"]);
});

test("ends when its view goes, tells nobody, and starts again for the next view", async () => {
  const { stream, track } = createMicrophone();
  const { conversation, attach, connect, statuses } = setup(async () => stream);
  const leave = attach();
  const listener = vi.fn();
  conversation.toggle();
  await vi.waitFor(() => expect(connect).toHaveBeenCalledOnce());
  const { signal } = connect.mock.calls[0]![0];
  conversation.subscribe(listener);
  leave();
  expect(conversation.state().status).toBe("idle");
  expect(listener).toHaveBeenCalledOnce();
  await Promise.resolve();
  expect(signal.aborted).toBe(true);
  expect(track.stop).toHaveBeenCalledOnce();
  expect(statuses).toEqual(["preparing"]);
  conversation.toggle();
  expect(conversation.state().status).toBe("idle");
  attach();
  conversation.toggle();
  await vi.waitFor(() => expect(connect).toHaveBeenCalledTimes(2));
});

test("keeps its state while nothing about it changed", async () => {
  const { conversation, log, attach, connect } = setup(async () => createMicrophone().stream);
  attach();
  conversation.toggle();
  await vi.waitFor(() => expect(connect).toHaveBeenCalledOnce());
  const { onEvent } = connect.mock.calls[0]![0];
  const heard = vi.fn(conversation.messages);
  onEvent({ type: "person-started", id: "p" });
  const state = conversation.state();
  conversation.subscribe(heard);
  onEvent({ type: "person-started", id: "p" });
  onEvent({ type: "person-text", id: "p", text: "Which invoices" });
  expect(conversation.state()).toBe(state);
  expect(heard.mock.results.at(-1)?.value).toMatchObject([{ from: "user" }]);
  heard.mockClear();
  log.report({
    id: "other",
    runId: "other",
    type: "run.started",
    agentId: "other",
    title: "Other",
  });
  expect(heard).not.toHaveBeenCalled();
});
