---
"@culmen/core": minor
---

Add live voice conversations as `@culmen/core/engines/voice-session`. `createVoiceSession` plays the agent, writes what both sides say into a run log, and keeps only the words that were heard when the agent is cut off. `createWebRtcVoice` from `@culmen/core/adapters/webrtc-voice` connects it over WebRTC, and `VoiceTransport` is the port for any other service.
