import { announceNews } from "../announce.ts";
import { isSafeUrl } from "../contract.ts";
import { a2uiBasicFunctions } from "./a2ui-functions.ts";
import { isA2uiValidation, own, toA2uiBoolean, toA2uiNumber, toA2uiText } from "./a2ui-values.ts";

export { toA2uiBoolean, toA2uiNumber, toA2uiText };

export const callA2ui = (name: string, args: Readonly<Record<string, unknown>>): unknown => {
  try {
    return own(a2uiBasicFunctions, name)?.run(args);
  } catch {
    return undefined;
  }
};

export const firstProblem = (
  ...checks: readonly (readonly [result: unknown, message?: string])[]
): string | undefined => {
  const problems = checks
    .filter(([result]) => !toA2uiBoolean(result))
    .map(([result, message = ""]) =>
      isA2uiValidation(result) && typeof result.message === "string" ? result.message : message,
    );
  return problems.find((problem) => problem !== "") ?? problems[0];
};

export const given = <T extends object>(props: T) =>
  Object.fromEntries(Object.entries(props).filter(([, value]) => value !== undefined)) as {
    [K in keyof T]?: Exclude<T[K], undefined>;
  };

export const textsOf = (value: unknown): readonly string[] =>
  Array.isArray(value) ? value.filter((item) => typeof item === "string") : [];

export const closeDialog = (open: readonly string[], dialog: string) => {
  const at = open.indexOf(dialog);
  return at === -1 ? open : open.slice(0, at);
};

export const numberOr = <T>(value: unknown, otherwise: T): number | T =>
  typeof value === "number" && Number.isFinite(value) ? value : otherwise;

export const safeUrl = (url: unknown): string =>
  typeof url === "string" && isSafeUrl(url) ? url : "";

export const queueA2uiLive = (element: HTMLElement | null) => {
  const politeness = element?.getAttribute("aria-live");
  if (!element || !politeness) return;
  element.setAttribute("aria-live", "off");
  let stop: (() => void) | undefined;
  const timer = setTimeout(() => {
    if (element.isConnected)
      stop = announceNews(element, politeness === "assertive" ? "quiet" : "brief");
    else element.setAttribute("aria-live", politeness);
  });
  return () => {
    clearTimeout(timer);
    stop?.();
    element.setAttribute("aria-live", politeness);
  };
};
