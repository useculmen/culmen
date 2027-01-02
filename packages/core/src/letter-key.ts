const otherScript = /^(?!\p{Script=Latin})[\p{Letter}\p{Mark}]+$/u;

export const letterOf = ({ key, code }: Pick<KeyboardEvent, "key" | "code">): string =>
  (otherScript.test(key) && /^Key([A-Z])$/.exec(code)?.[1]?.toLowerCase()) || key.toLowerCase();
