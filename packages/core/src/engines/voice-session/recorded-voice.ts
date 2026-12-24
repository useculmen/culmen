export interface RecordedVoice {
  levels: number[];
  wordsAt: (frame: number) => number;
}

export const speak = (text: string, seed: number): RecordedVoice => {
  let last = seed;
  const random = () => {
    last = (last * 16_807) % 2_147_483_647;
    return last / 2_147_483_647;
  };
  const levels: number[] = [];
  const middles: number[] = [];
  for (const word of text.split(/\s+/)) {
    const length = Math.round((word.length + 1.5) * 2.6 * (0.7 + random() * 0.6));
    middles.push(levels.length + length / 2);
    for (let frame = 0; frame < length; frame += 1) levels.push(0.05 + random() * 0.3);
    const pause = /[.!?]$/.test(word) ? 18 + random() * 20 : word.endsWith(",") ? random() * 14 : 0;
    for (let frame = 0; frame < pause; frame += 1) levels.push(random() * 0.0008);
  }
  return { levels, wordsAt: (frame) => middles.filter((middle) => middle <= frame).length };
};
