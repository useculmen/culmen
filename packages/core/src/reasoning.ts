export const reasoningLabel = (streaming: boolean, seconds?: number): string => {
  if (streaming) return "Reasoning";
  if (seconds === undefined) return "Reasoning";
  if (seconds < 1) return "Reasoned for less than a second";
  const rounded = Math.round(seconds);
  return `Reasoned for ${rounded} ${rounded === 1 ? "second" : "seconds"}`;
};
