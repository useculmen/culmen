const rate = 8000;

const text = (view: DataView, at: number, value: string) =>
  [...value].forEach((letter, index) => view.setUint8(at + index, letter.charCodeAt(0)));

export const loudness = (seconds: number) =>
  Array.from({ length: Math.round(seconds * 8) }, (_, step) => {
    const phrase = Math.abs(Math.sin(step / 5.3) * Math.cos(step / 11));
    return Math.min(1, 0.15 + phrase * (0.55 + 0.4 * Math.abs(Math.sin(step * 1.7))));
  });

export const toneUrl = (seconds: number) => {
  const count = rate * seconds;
  const view = new DataView(new ArrayBuffer(44 + count));
  text(view, 0, "RIFF");
  view.setUint32(4, 36 + count, true);
  text(view, 8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  text(view, 36, "data");
  view.setUint32(40, count, true);
  const peaks = loudness(seconds);
  for (let at = 0; at < count; at += 1) {
    const loud = peaks[Math.floor((at / count) * peaks.length)]!;
    view.setUint8(44 + at, 128 + Math.sin((at / rate) * 2 * Math.PI * 180) * 40 * loud);
  }
  const bytes = new Uint8Array(view.buffer);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return `data:audio/wav;base64,${btoa(binary)}`;
};
