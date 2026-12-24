import { changedBy, type ChangeDetails } from "./change.ts";
import type { PromptToken } from "./prompt.ts";
import { sameValue } from "./same-value.ts";

interface ReferenceBase {
  surface: string;
  label: string;
  version?: string;
}

export type ReferenceTarget =
  | { kind: "surface" }
  | { kind: "items"; items: readonly string[] }
  | { kind: "cells"; rows: readonly string[]; columns: readonly string[] }
  | { kind: "passage"; item: string; start: number; end: number; quote?: string }
  | { kind: "time"; item?: string; from: string; to?: string };

export type Reference = ReferenceBase & ReferenceTarget;

export type ReferenceKind = Reference["kind"];

export type ReferenceStatus = "current" | "outdated" | "missing" | "unknown";

const scheme = "culmen-reference:";

const fieldsOf = (reference: ReferenceTarget): [string, string][] => {
  switch (reference.kind) {
    case "surface":
      return [];
    case "items":
      return reference.items.map((item) => ["item", item]);
    case "cells":
      return [
        ...reference.rows.map((row): [string, string] => ["row", row]),
        ...reference.columns.map((column): [string, string] => ["column", column]),
      ];
    case "passage":
      return [
        ["item", reference.item],
        ["start", String(reference.start)],
        ["end", String(reference.end)],
        ...(reference.quote === undefined
          ? []
          : [["quote", reference.quote] satisfies [string, string]]),
      ];
    case "time":
      return [
        ...(reference.item === undefined
          ? []
          : [["item", reference.item] satisfies [string, string]]),
        ["from", reference.from],
        ...(reference.to === undefined ? [] : [["to", reference.to] satisfies [string, string]]),
      ];
  }
};

const sortedFields = (reference: Reference) =>
  fieldsOf(reference)
    .map((field) => JSON.stringify(field))
    .toSorted();

export const isSameReference = (a: Reference, b: Reference): boolean =>
  a.surface === b.surface && a.kind === b.kind && sameValue(sortedFields(a), sortedFields(b));

const encode = (text: string) =>
  encodeURIComponent(text).replace(/[()]/g, (bracket) => (bracket === "(" ? "%28" : "%29"));

export const referenceToUri = (reference: Reference): string => {
  const { surface, kind, label, version } = reference;
  const fields = new URLSearchParams(fieldsOf(reference));
  fields.append("label", label);
  if (version !== undefined) fields.append("version", version);
  return `${scheme}${encode(surface)}/${kind}?${fields}`;
};

const placeIn = (text: string | null): number | undefined =>
  text !== null && /^\d+$/.test(text) ? Number(text) : undefined;

const targetOf = (kind: string, fields: URLSearchParams) => {
  const item = fields.get("item");
  switch (kind) {
    case "surface":
      return { kind } as const;
    case "items": {
      const items = fields.getAll("item");
      return items.length > 0 ? ({ kind, items } as const) : undefined;
    }
    case "cells": {
      const rows = fields.getAll("row");
      const columns = fields.getAll("column");
      return rows.length > 0 && columns.length > 0 ? ({ kind, rows, columns } as const) : undefined;
    }
    case "passage": {
      const start = placeIn(fields.get("start"));
      const end = placeIn(fields.get("end"));
      const quote = fields.get("quote");
      return item !== null && start !== undefined && end !== undefined && start < end
        ? ({ kind, item, start, end, ...(quote !== null && { quote }) } as const)
        : undefined;
    }
    case "time": {
      const from = fields.get("from");
      const to = fields.get("to");
      return from
        ? ({ kind, from, ...(item !== null && { item }), ...(to !== null && { to }) } as const)
        : undefined;
    }
    default:
      return undefined;
  }
};

const decode = (text: string) => {
  try {
    return decodeURIComponent(text);
  } catch {
    return "";
  }
};

export const uriToReference = (uri: string): Reference | undefined => {
  const match = /^culmen-reference:([^/?#]+)\/([a-z]+)\?([^#]*)$/.exec(uri);
  if (!match) return undefined;
  const surface = decode(match[1]!);
  const fields = new URLSearchParams(match[3]);
  const target = targetOf(match[2]!, fields);
  const label = fields.get("label");
  const version = fields.get("version");
  return surface && target && label
    ? { surface, label, ...(version !== null && { version }), ...target }
    : undefined;
};

export const referenceToken = (reference: Reference): PromptToken => ({
  type: "reference",
  value: referenceToUri(reference),
  label: reference.label,
});

export const tokenReference = ({ type, value }: PromptToken): Reference | undefined =>
  type === "reference" ? uriToReference(value) : undefined;

const sorted = (_: string, value: unknown) =>
  typeof value === "object" && value !== null && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value).toSorted(([a], [b]) => (a < b ? -1 : 1)))
    : value;

export const referenceVersion = (values: readonly unknown[]): string => {
  let high = 0xdeadbeef;
  let low = 0x41c6ce57;
  for (const char of JSON.stringify(values, sorted)) {
    const code = char.codePointAt(0)!;
    high = Math.imul(high ^ code, 2654435761);
    low = Math.imul(low ^ code, 1597334677);
  }
  high = Math.imul(high ^ (high >>> 16), 2246822507) ^ Math.imul(low ^ (low >>> 13), 3266489909);
  low = Math.imul(low ^ (low >>> 16), 2246822507) ^ Math.imul(high ^ (high >>> 13), 3266489909);
  return `${(high >>> 0).toString(36)}-${(low >>> 0).toString(36)}`;
};

export type ReferenceHidden = "filter" | "closed" | "busy" | "unloaded";

export interface RevealOptions {
  focus: boolean;
  signal: AbortSignal;
}

export interface ReferenceSurface {
  versionOf: (reference: Reference) => string | null | undefined;
  loadVersion?: (
    reference: Reference,
    signal: AbortSignal,
  ) => Promise<string | null | undefined> | string | null | undefined;
  reveal: (
    reference: Reference,
    options: RevealOptions,
  ) => Promise<ReferenceHidden | undefined> | ReferenceHidden | undefined;
}

export interface CheckedReference {
  status: ReferenceStatus;
  version?: string;
}

export interface RevealedReference {
  status: ReferenceStatus;
  hidden?: ReferenceHidden;
}

export interface References {
  add: (name: string, surface: ReferenceSurface) => () => void;
  statusOf: (reference: Reference) => ReferenceStatus;
  check: (reference: Reference, signal?: AbortSignal) => Promise<CheckedReference>;
  reveal: (reference: Reference, details?: ChangeDetails) => Promise<RevealedReference>;
}

export interface ReferenceProps {
  surface?: string;
  references?: References;
  onRefer?: (reference: Reference, details: ChangeDetails<"reference-press">) => void;
}

const statusFrom = (
  { kind, version }: Reference,
  now: string | null | undefined,
): ReferenceStatus => {
  if (kind === "surface") return "current";
  if (now === undefined) return "unknown";
  if (now === null) return "missing";
  return version === undefined || version === now ? "current" : "outdated";
};

export const createReferences = (): References => {
  const surfaces = new Map<string, ReferenceSurface>();
  let revealing: AbortController | undefined;

  const check = async (
    reference: Reference,
    signal = new AbortController().signal,
  ): Promise<CheckedReference> => {
    const surface = surfaces.get(reference.surface);
    if (!surface) return { status: "unknown" };
    const known = surface.versionOf(reference);
    const version =
      known === undefined && reference.kind !== "surface"
        ? await surface.loadVersion?.(reference, signal)
        : known;
    return { status: statusFrom(reference, version), ...(version && { version }) };
  };

  return {
    add: (name, surface) => {
      if (surfaces.has(name)) throw new Error(`Two surfaces are named "${name}".`);
      surfaces.set(name, surface);
      return () => {
        if (surfaces.get(name) === surface) surfaces.delete(name);
      };
    },
    statusOf: (reference) => {
      const surface = surfaces.get(reference.surface);
      return surface ? statusFrom(reference, surface.versionOf(reference)) : "unknown";
    },
    check,
    reveal: async (reference, details) => {
      revealing?.abort();
      const { signal } = (revealing = new AbortController());
      const surface = surfaces.get(reference.surface);
      const focus = details !== undefined && changedBy(details) === "person";
      try {
        const { status } = await check(reference, signal);
        if (signal.aborted || !surface || status === "missing") return { status };
        const hidden = await surface.reveal(reference, { focus, signal });
        return { status, ...(hidden && { hidden }) };
      } catch (cause) {
        if (signal.aborted) return { status: "unknown" };
        throw cause;
      }
    },
  };
};
