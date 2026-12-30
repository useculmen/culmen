import type { VoiceTransport } from "@culmen/core/engines/voice-session";
import type { ToolResult } from "@culmen/core/engines/bridge";
import { recognition } from "./can-hear.ts";
import { respond } from "./sample-agent.ts";

interface Heard {
  resultIndex: number;
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
}

const plain = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{N} ]/gu, "")
    .trim();

export const browserVoice: VoiceTransport = {
  connect: async ({ microphone, signal, onEvent }) => {
    const Recognizer = recognition();
    if (!Recognizer)
      throw new DOMException("This browser cannot hear speech.", "NotSupportedError");
    const context = new AudioContext();
    const answers = new Map<string, (result: ToolResult) => void>();
    const listening = Object.assign(new Recognizer(), {
      continuous: true,
      interimResults: true,
      lang: "en-US",
    });
    const isMuted = () => !microphone.getAudioTracks().some(({ enabled }) => enabled);
    let count = 0;
    let person: string | undefined;
    let speaking: { id: string; words: string } | undefined;
    let interrupting: number | undefined;
    const opened = performance.now();

    const call = (after: string, tool: string, input: Record<string, unknown>) =>
      new Promise<ToolResult>((resolve) => {
        const id = `call-${++count}`;
        answers.set(id, resolve);
        onEvent({ type: "tool-call", id, tool, input, after });
      });

    const quiet = () => {
      speaking = undefined;
      speechSynthesis.cancel();
    };

    const speak = (text: string) => {
      const id = `agent-${++count}`;
      const speech = new SpeechSynthesisUtterance(text);
      speech.lang = "en-US";
      speech.addEventListener("end", () => {
        if (speaking?.id !== id) return;
        speaking = undefined;
        onEvent({ type: "agent-stopped", id });
      });
      interrupting = undefined;
      speaking = { id, words: plain(text) };
      onEvent({ type: "agent-text", id, delta: text });
      onEvent({ type: "agent-started", id });
      speechSynthesis.speak(speech);
    };

    const hear = (text: string, isFinal: boolean) => {
      if (isMuted() || speaking?.words.includes(plain(text))) return;
      const now = (performance.now() - opened) / 1000;
      if (speaking && !isFinal) {
        interrupting ??= now;
        return;
      }
      if (speaking) {
        quiet();
        onEvent({ type: "interrupted" });
      }
      if (person === undefined) {
        person = `person-${++count}`;
        onEvent({ type: "person-started", id: person, at: interrupting ?? now });
        interrupting = undefined;
      }
      const id = person;
      onEvent({ type: "person-text", id, text, done: isFinal });
      if (!isFinal) return;
      onEvent({ type: "person-stopped", id, at: now });
      person = undefined;
      void respond((tool, input) => call(id, tool, input)).then((answer) => {
        if (answer && person === undefined && !signal.aborted) speak(answer);
      });
    };

    listening.addEventListener("result", (event) => {
      const { resultIndex, results } = event as Event & Heard;
      for (const result of Array.from(results).slice(resultIndex))
        hear(result[0]!.transcript, result.isFinal);
    });
    listening.addEventListener("error", (event) => {
      const { error } = event as Event & { error: string };
      if (error !== "no-speech" && error !== "aborted" && !signal.aborted)
        onEvent({ type: "closed", error });
    });
    listening.addEventListener("end", () => {
      if (!signal.aborted) listening.start();
    });
    signal.addEventListener("abort", () => {
      listening.abort();
      quiet();
      void context.close();
    });
    listening.start();

    return {
      sound: context.createMediaStreamDestination().stream,
      cut: quiet,
      close: () => undefined,
      answer: (id, result) => {
        answers.get(id)?.(result);
        answers.delete(id);
      },
    };
  },
};
