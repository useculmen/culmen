import { onTestFinished } from "vitest";

export const createTone = () => {
  const context = new AudioContext();
  onTestFinished(() => context.close());
  const tone = context.createOscillator();
  const output = context.createMediaStreamDestination();
  tone.connect(output);
  tone.start();
  void context.resume();
  return output.stream;
};
