import type { A2uiNode } from "@culmen/core/adapters/a2ui";

export const record = (value: unknown): Readonly<Record<string, unknown>> =>
  typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Readonly<Record<string, unknown>>)
    : {};

export const records = (value: unknown) => (Array.isArray(value) ? value.map(record) : []);

export const accessibleName = (node: A2uiNode) => node.accessibility.label;

export const number = (value: unknown, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) ? value : fallback;
