const special = /[&<>"]|[^\t\n\r\u{20}-\u{D7FF}\u{E000}-\u{FFFD}\u{10000}-\u{10FFFF}]/gu;

const entities: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
};

export const escapeXml = (text: string): string =>
  text.replace(special, (character) => entities[character] ?? "");

export class XmlError extends Error {
  readonly isUnusual: boolean;

  constructor(isUnusual = false) {
    super("This XML is damaged or holds something that is not read.");
    this.name = "XmlError";
    this.isUnusual = isUnusual;
  }
}

const characters: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
};

const reference = /&(?:#(\d{1,7})|#x([\da-f]{1,6})|(amp|lt|gt|quot|apos));|&/gi;

const isAllowed = (code: number) =>
  code === 9 ||
  code === 10 ||
  code === 13 ||
  (code >= 0x20 && code <= 0xd7_ff) ||
  (code >= 0xe0_00 && code <= 0xff_fd) ||
  (code >= 0x1_00_00 && code <= 0x10_ff_ff);

export const readXmlText = (raw: string): string => {
  const text = raw.includes("\r") ? raw.replaceAll(/\r\n?/g, "\n") : raw;
  if (!text.includes("&")) return text;
  return text.replaceAll(reference, (_, decimal?: string, hex?: string, name?: string) => {
    if (name !== undefined) {
      const character = characters[name];
      if (character === undefined) throw new XmlError();
      return character;
    }
    const code = decimal === undefined ? parseInt(hex ?? "", 16) : Number(decimal);
    if (!isAllowed(code)) throw new XmlError();
    return String.fromCodePoint(code);
  });
};

export const readStoredText = (raw: string): string => {
  const text = readXmlText(raw);
  return text.includes("_x")
    ? text.replaceAll(/_x([\da-f]{4})_/gi, (_, code: string) =>
        String.fromCharCode(parseInt(code, 16)),
      )
    : text;
};
