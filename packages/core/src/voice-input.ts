export const voiceInputStatuses = ["idle", "preparing", "running", "pending", "failed"] as const;

export type VoiceInputStatus = (typeof voiceInputStatuses)[number];

export type VoiceProblem = "denied" | "missing" | "unsupported" | "failed";

export const formatRecordingTime = (seconds: number) => {
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
};
