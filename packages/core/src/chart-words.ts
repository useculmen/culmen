export const wordSize = 12;
export const wordLine = 16;

const wide = /[\u1100-\u11FF\u2E80-\uA4CF\uAC00-\uD7FF\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFF60]/;

const widthOf = (letter: string) => {
  if (letter.length > 1 || wide.test(letter) || /[ÆŒЖМФШЩЫЮ]/.test(letter)) return 13;
  if (/[ .,:;|!'ijlI]/.test(letter)) return 3.2;
  if (/[frt()/]/.test(letter)) return 5;
  if (/[MWmw@%&€æœ©®™→]/.test(letter)) return 12;
  if (/[жмфшщыю]/.test(letter)) return 11;
  if (/[OQ]/.test(letter)) return 10;
  if (/[bdgopq\d]/.test(letter)) return 8;
  return /\p{Lu}/u.test(letter) ? 9 : 7;
};

export const wordsWidth = (text: string) =>
  Array.from(text).reduce((width, letter) => width + widthOf(letter), 0);

export const wrapWords = (text: string, room: number): string[] | undefined => {
  const lines: string[] = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (wordsWidth(word) > room) return undefined;
    const longer = `${lines.at(-1)} ${word}`;
    if (lines.length > 0 && wordsWidth(longer) <= room) lines[lines.length - 1] = longer;
    else lines.push(word);
  }
  return lines.length > 0 ? lines : undefined;
};
