import { toA2uiText as text, type A2uiNode } from "@culmen/core/adapters/a2ui";

export const record = (value: unknown): Readonly<Record<string, unknown>> =>
  typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Readonly<Record<string, unknown>>)
    : {};

export const records = (value: unknown) => (Array.isArray(value) ? value.map(record) : []);

export const accessibleName = (node: A2uiNode) => node.accessibility.label;

export const number = (value: unknown, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) ? value : fallback;

export const fieldLabel = (node: A2uiNode) => text(node.props["label"]) || accessibleName(node);

export const limits = (node: A2uiNode, read: (value: unknown) => string | undefined) => {
  const min = read(node.props["min"]);
  const max = read(node.props["max"]);
  return { ...(min === undefined ? {} : { min }), ...(max === undefined ? {} : { max }) };
};

export const fieldText = (node: A2uiNode, errors: readonly string[]) => ({
  label: fieldLabel(node),
  invalid: errors.length > 0,
  error: errors[0],
  ...(node.accessibility.description === undefined
    ? {}
    : { description: node.accessibility.description }),
});
