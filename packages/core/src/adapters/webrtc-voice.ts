import type { ToolResult } from "../engines/bridge/offers.ts";
import type {
  HeardMessage,
  VoiceEvent,
  VoiceTool,
  VoiceTransport,
} from "../engines/voice-session/index.ts";

export interface WebRtcVoiceOptions {
  exchange: (offer: string, signal: AbortSignal) => Promise<string>;
  read: (message: unknown) => readonly VoiceEvent[];
  cut: (heard: HeardMessage) => readonly unknown[];
  offer?: (tools: readonly VoiceTool[]) => readonly unknown[];
  answer?: (id: string, result: ToolResult) => readonly unknown[];
  channel?: string;
  configuration?: RTCConfiguration;
}

export const createWebRtcVoice = ({
  exchange,
  read,
  cut,
  offer,
  answer,
  channel: name = "events",
  configuration,
}: WebRtcVoiceOptions): VoiceTransport => ({
  connect: async ({ microphone, signal, onEvent, tools }) => {
    const peer = new RTCPeerConnection(configuration);
    const channel = peer.createDataChannel(name);
    const sound = new MediaStream();
    const close = () => {
      channel.close();
      peer.close();
    };
    const opened = Promise.withResolvers<void>();
    opened.promise.catch(() => undefined);
    let isOpen = false;
    const lose = () => {
      const error = new Error("The voice connection was lost.");
      if (isOpen) onEvent({ type: "closed", error });
      else opened.reject(error);
      close();
    };
    signal.addEventListener("abort", () => {
      opened.reject(signal.reason as Error);
      close();
    });
    peer.addEventListener("track", ({ track }) => sound.addTrack(track));
    peer.addEventListener("connectionstatechange", () => {
      if (peer.connectionState === "failed") lose();
    });
    channel.addEventListener("open", () => opened.resolve());
    channel.addEventListener("close", () => {
      if (!signal.aborted && peer.connectionState !== "closed") lose();
    });
    channel.addEventListener("message", ({ data }) => {
      for (const event of read(JSON.parse(String(data)))) onEvent(event);
    });
    const send = (messages: readonly unknown[]) => {
      if (channel.readyState !== "open") return;
      for (const message of messages) channel.send(JSON.stringify(message));
    };
    let offered = "";
    const offerTools = () => {
      if (!offer || !tools || signal.aborted) return;
      const current = tools.current();
      const next = JSON.stringify(current);
      if (next === offered) return;
      offered = next;
      send(offer(current));
    };
    try {
      for (const track of microphone.getAudioTracks()) peer.addTrack(track, microphone);
      await peer.setLocalDescription();
      const sdp = await exchange(peer.localDescription!.sdp, signal);
      signal.throwIfAborted();
      await peer.setRemoteDescription({ type: "answer", sdp });
      await opened.promise;
      isOpen = true;
      offerTools();
      const unsubscribe = tools?.subscribe(offerTools);
      if (unsubscribe) signal.addEventListener("abort", unsubscribe, { once: true });
    } catch (error) {
      close();
      throw error;
    }
    return {
      sound,
      close,
      cut: (heard) => send(cut(heard)),
      ...(answer && {
        answer: (id: string, result: ToolResult) => send(answer(id, result)),
      }),
    };
  },
});
