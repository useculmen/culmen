import type { A2uiComponent } from "../../adapters/a2ui-messages.ts";
import { fillA2uiTemplate } from "../../adapters/a2ui-template.ts";
import {
  isRecord,
  readA2uiData,
  resolveA2uiPath,
  toA2uiText,
  type A2uiFields,
  type A2uiValue,
} from "../../adapters/a2ui-values.ts";
import { meets } from "./parts.ts";

const gap = "\0";
const webAddress = /https?:|(?<![a-z])(?:mailto|tel):|www\.|[/\\][\t\n\r]*[/\\]/i;
const startsOf = (word: string) => Array.from(word, (_, index) => word.slice(0, index + 1));
const addressStart = new RegExp(
  `(?:^|[^a-z])(?:${["https", "mailto", "tel", "www"].flatMap(startsOf).join("|")})$`,
  "i",
);
const wholeLink = /\(https?:\/\/[^\s<>\\]*[ \t\n\r]/gi;
const loneSlash = /^[^!-~]*[/\\][^!-~]*$/;
const slashFirst = /^[^!-~]*[/\\]/;

const textsIn = (value: unknown): string[] => {
  if (typeof value === "string") return [value];
  return typeof value === "object" && value !== null ? Object.values(value).flatMap(textsIn) : [];
};

const listsIn = (value: unknown): unknown[] => {
  if (Array.isArray(value)) return value;
  return isRecord(value) ? Object.values(value).flatMap(listsIn) : [];
};

const formsAddress = (runs: readonly string[]) =>
  runs.some((run) => {
    const pieces = run.split(gap);
    return [pieces, run.replaceAll(/[\t\n\r\\']/g, "").split(gap)].some(
      (shown) =>
        shown.some((piece) => webAddress.test(piece)) ||
        shown.slice(0, -1).some((piece) => addressStart.test(piece)),
    );
  }) ||
  runs
    .flatMap((run) => run.split(gap))
    .some(
      (piece, index, pieces) =>
        loneSlash.test(piece) &&
        pieces.some((other, position) => position !== index && slashFirst.test(other)),
    );

const withoutLinks = (run: string) =>
  `${run}\n`
    .split(gap)
    .map((piece) => piece.replaceAll(wholeLink, "( "))
    .join(gap);

const isFixed = (value: unknown): boolean => {
  if (typeof value === "string") return !value.includes("${");
  if (Array.isArray(value)) return value.every(isFixed);
  if (!isRecord(value)) return true;
  return (
    !Object.hasOwn(value, "@call") &&
    !Object.hasOwn(value, "@path") &&
    Object.entries(value).flat().every(isFixed)
  );
};

const isMixed = (value: unknown) =>
  typeof value === "object" &&
  value !== null &&
  !Object.hasOwn(value, "@path") &&
  !Object.hasOwn(value, "@call") &&
  !isFixed(value);

const apart = (text: string) => gap + text + gap;

const startsAddress = (texts: readonly string[]) =>
  formsAddress(texts.map(apart)) || texts.some((text) => slashFirst.test(text));

export const addressFinder = (values: A2uiValue, sources: readonly string[]) => {
  const inValues = startsAddress(textsIn(values));
  const inLists = startsAddress(listsIn(values).flatMap(textsIn));
  const aroundSource = (path: string) =>
    inValues && sources.some((source) => source.startsWith(`${path}/`) && source !== path);

  const callBuilds = (call: A2uiFields, isMarkdown: boolean): boolean => {
    const runs: string[] = [];
    let found = false;
    const bound = (given: string): string => {
      const path = resolveA2uiPath(given);
      found ||= aroundSource(path);
      const value = toA2uiText(readA2uiData(values, path));
      const isSource = sources.some((source) => meets(path, source));
      if (given.startsWith("/")) return isSource ? gap : value;
      found ||= inLists;
      if (!isSource) runs.push(apart(value));
      return gap;
    };
    const template = (text: string): string => {
      try {
        return fillA2uiTemplate(text, read);
      } catch {
        return "";
      }
    };
    const within = (value: unknown) => {
      const text = read(value);
      if (text !== gap) runs.push(apart(template(text)));
    };
    const read = (value: unknown): string => {
      if (typeof value === "string") runs.push(apart(template(value)));
      else if (Array.isArray(value)) value.forEach(within);
      else if (isRecord(value)) {
        if (typeof value["@path"] === "string") return bound(value["@path"]);
        if (Object.hasOwn(value, "@call")) {
          const { args } = value;
          const isWritten = isRecord(args) && typeof args["value"] === "string";
          if (value["@call"] === "formatString" && !isWritten) found ||= inValues;
          within(args);
        } else Object.entries(value).flat().forEach(within);
      }
      return gap;
    };
    const { args } = call;
    const text = isRecord(args) ? args["value"] : undefined;
    if (call["@call"] === "formatString" && typeof text === "string") {
      const run = template(text);
      runs.push(isMarkdown ? withoutLinks(run) : run);
    } else read(call);
    return found || formsAddress(runs);
  };

  const builds = (value: unknown): boolean => {
    if (Array.isArray(value)) return value.some(builds);
    if (!isRecord(value)) return false;
    if (typeof value["@path"] === "string") return aroundSource(resolveA2uiPath(value["@path"]));
    if (Object.hasOwn(value, "@call")) return !isFixed(value["args"]) && callBuilds(value, false);
    return Object.values(value).some(builds);
  };

  return ({ "@checks": _checks, action, children, ...shown }: A2uiComponent): boolean =>
    builds(shown) ||
    (shown.component === "Markdown" && isRecord(children) && Object.hasOwn(children, "@call")
      ? !isFixed(children["args"]) && callBuilds(children, true)
      : builds(children)) ||
    builds(isRecord(action) ? action["functionCall"] : undefined) ||
    isMixed(children) ||
    isMixed(shown["text"]);
};
