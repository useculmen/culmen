import { XmlError } from "../zip/xml.ts";

export interface XmlHandler {
  open: (name: string, attributes: string, path: readonly string[]) => void;
  close: (name: string, path: readonly string[]) => void;
  text: (raw: string) => void;
}

const longestTag = 262_144;
const deepest = 100;

const doubleQuote = 34;
const singleQuote = 39;
const slash = 47;
const lessThan = 60;
const moreThan = 62;

const tagEnd = (text: string, start: number) => {
  let quote = 0;
  for (let at = start; at < text.length; at += 1) {
    const code = text.charCodeAt(at);
    if (quote !== 0) {
      if (code === quote) quote = 0;
    } else if (code === moreThan) return at;
    else if (code === doubleQuote || code === singleQuote) quote = code;
    else if (code === lessThan) throw new XmlError();
  }
  return -1;
};

const nameEnd = (text: string, start: number, end: number) => {
  let at = start;
  while (at < end && text.charCodeAt(at) > 32 && text.charCodeAt(at) !== slash) at += 1;
  return at;
};

const localName = (text: string, start: number, end: number) => {
  const name = text.slice(start, end);
  const colon = name.indexOf(":");
  const local = colon === -1 ? name : name.slice(colon + 1);
  if (local === "") throw new XmlError();
  return local;
};

export const createXmlScanner = ({ open, close, text }: XmlHandler) => {
  const path: string[] = [];
  let rest = "";
  let hasRoot = false;

  const addText = (raw: string) => {
    if (path.length > 0) text(raw);
    else if (raw.trim() !== "") throw new XmlError();
  };

  const closeTag = (name: string) => {
    if (path.pop() !== name) throw new XmlError();
    close(name, path);
  };

  const readTag = (all: string, start: number, end: number) => {
    if (all.charCodeAt(start) === slash) {
      closeTag(localName(all, start + 1, nameEnd(all, start + 1, end)));
      return;
    }
    const isEmpty = all.charCodeAt(end - 1) === slash;
    const last = isEmpty ? end - 1 : end;
    const after = nameEnd(all, start, last);
    const name = localName(all, start, after);
    if (path.length === 0 && hasRoot) throw new XmlError();
    if (path.length >= deepest) throw new XmlError();
    hasRoot = true;
    open(name, all.slice(after, last), path);
    path.push(name);
    if (isEmpty) closeTag(name);
  };

  const readSpecial = (all: string, start: number): number => {
    const isSpecial = (mark: string) => mark.startsWith(all.slice(start, start + mark.length));
    const after = (mark: string, ends: string) => {
      const end = all.indexOf(ends, start + mark.length);
      return end === -1 ? -1 : end + ends.length;
    };
    if (all.startsWith("<?", start)) return after("<?", "?>");
    if (all.startsWith("<!--", start)) return after("<!--", "-->");
    if (all.startsWith("<![CDATA[", start)) {
      const end = after("<![CDATA[", "]]>");
      if (end !== -1) addText(all.slice(start + 9, end - 3).replaceAll("&", "&amp;"));
      return end;
    }
    if (all.startsWith("<!DOCTYPE", start)) throw new XmlError(true);
    if (["<!--", "<![CDATA[", "<!DOCTYPE"].some(isSpecial)) return -1;
    throw new XmlError();
  };

  return {
    push: (chunk: string) => {
      const all = rest + chunk;
      let at = 0;
      while (at < all.length) {
        const start = all.indexOf("<", at);
        if (start !== at) addText(all.slice(at, start === -1 ? undefined : start));
        if (start === -1) break;
        const next = all[start + 1];
        let end = -1;
        if (next === "?" || next === "!") end = readSpecial(all, start);
        else if (next !== undefined) {
          const last = tagEnd(all, start + 1);
          if (last !== -1) {
            readTag(all, start + 1, last);
            end = last + 1;
          }
        }
        if (end === -1) {
          rest = all.slice(start);
          if (rest.length > longestTag) throw new XmlError();
          return;
        }
        at = end;
      }
      rest = "";
    },
    end: () => {
      if (rest !== "" || path.length > 0 || !hasRoot) throw new XmlError();
    },
  };
};

const isSpace = (code: number) => code <= 32;

export const attributesOf = (raw: string): Readonly<Record<string, string>> => {
  const found: Record<string, string> = {};
  let at = 0;
  for (;;) {
    while (at < raw.length && isSpace(raw.charCodeAt(at))) at += 1;
    if (at >= raw.length) return found;
    const equals = raw.indexOf("=", at);
    if (equals === -1) throw new XmlError();
    let start = equals + 1;
    while (isSpace(raw.charCodeAt(start))) start += 1;
    const quote = raw[start];
    const end = quote === '"' || quote === "'" ? raw.indexOf(quote, start + 1) : -1;
    if (end === -1) throw new XmlError();
    const name = raw.slice(at, equals).trimEnd();
    const colon = name.indexOf(":");
    const local = colon === -1 ? name : name.slice(colon + 1);
    if (colon === -1 || !Object.hasOwn(found, local)) found[local] = raw.slice(start + 1, end);
    at = end + 1;
  }
};
