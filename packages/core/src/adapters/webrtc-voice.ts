import type { HeardMessage, VoiceEvent, VoiceTransport } from "../engines/voice-session/index.ts";

export interface WebRtcVoiceOptions {
  exchange: (offer: string, signal: AbortSignal) => Promise<string>;
  read: (message: unknown) => readonly VoiceEvent[];
  cut: (heard: HeardMessage) => readonly unknown[];
  channel?: string;
  configuration?: RTCConfiguration;
}

export const createWebRtcVoice = ({
  exchange,
  read,
  cut,
  channel: name = "events",
  configuration,
}: WebRtcVoiceOptions): VoiceTransport => ({
  connect: async ({ microphone, signal, onEvent }) => {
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
    try {
      for (const track of microphone.getAudioTracks()) peer.addTrack(track, microphone);
      await peer.setLocalDescription();
      const sdp = await exchange(peer.localDescription!.sdp, signal);
      signal.throwIfAborted();
      await peer.setRemoteDescription({ type: "answer", sdp });
      await opened.promise;
      isOpen = true;
    } catch (error) {
      close();
      throw error;
    }
    return {
      sound,
      close,
      cut: (heard) => {
        if (channel.readyState !== "open") return;
        for (const message of cut(heard)) channel.send(JSON.stringify(message));
      },
    };
  },
});
