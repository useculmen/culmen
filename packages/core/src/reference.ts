import type { PromptToken } from "./prompt.ts";
import { sameValue } from "./same-value.ts";

interface ReferenceBase {
  surface: string;
  label: string;
  version?: string;
}

export type Reference = ReferenceBase &
  (
    | { kind: "surface" }
    | { kind: "items"; items: readonly string[] }
    | { kind: "cells"; rows: readonly string[]; columns: readonly string[] }
    | { kind: "passage"; item: string; start: number; end: number; quote?: string }
    | { kind: "time"; item?: string; from: string; to?: string }
  );

export type ReferenceKind = Reference["kind"];

export type ReferenceStatus = "current" | "outdated" | "missing" | "unknown";

const scheme = "culmen-reference:";

const fieldsOf = (reference: Reference): [string, string][] => {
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

export interface ReferenceSurface {
  statusOf: (reference: Reference) => ReferenceStatus;
  reveal: (reference: Reference) => void | Promise<void>;
}

export interface References {
  add: (name: string, surface: ReferenceSurface) => () => void;
  statusOf: (reference: Reference) => ReferenceStatus;
  reveal: (reference: Reference) => Promise<ReferenceStatus>;
}

export const createReferences = (): References => {
  const surfaces = new Map<string, ReferenceSurface>();
  const statusOf = (reference: Reference) =>
    surfaces.get(reference.surface)?.statusOf(reference) ?? "unknown";
  return {
    add: (name, surface) => {
      if (surfaces.has(name)) throw new Error(`Two surfaces are named "${name}".`);
      surfaces.set(name, surface);
      return () => {
        if (surfaces.get(name) === surface) surfaces.delete(name);
      };
    },
    statusOf,
    reveal: async (reference) => {
      const status = statusOf(reference);
      if (status !== "missing") await surfaces.get(reference.surface)?.reveal(reference);
      return status;
    },
  };
};
