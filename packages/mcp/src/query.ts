import { checkData, stateProps, type ComponentSpec } from "@culmen/core";
import { find, inFramework, type Entry, type Framework } from "./catalog.ts";

const words = (text: string) =>
  (text.toLowerCase().match(/[a-z0-9]+/g) ?? []).map((word) =>
    word.length > 3 ? word.replace(/(?<!s)s$/, "") : word,
  );

const score = ({ id, spec }: Entry, query: string) => {
  const terms = words(query);
  const phrase = terms.join(" ");
  const joined = terms.join("");
  const name = words(id).join("");
  if (joined === name) return 100;
  const phrases = (spec.searchWords ?? []).map((entry) => words(entry).join(" "));
  const known = new Set(phrases.flatMap((entry) => entry.split(" ")));
  const text = new Set(words([spec.summary, ...(spec.behavior ?? []), ...spec.useWhen].join(" ")));
  return (
    (phrases.includes(phrase) ? 60 : 0) +
    (name.includes(joined) ? 40 : 0) +
    terms.filter((term) => name.includes(term)).length * 10 +
    terms.filter((term) => known.has(term)).length * 6 +
    terms.filter((term) => text.has(term)).length * 3
  );
};

export const search = (catalog: readonly Entry[], query: string, limit = 5) =>
  catalog
    .map((entry) => ({ entry, score: score(entry, query) }))
    .filter((hit) => hit.score > 0)
    .toSorted((a, b) => b.score - a.score || a.entry.id.localeCompare(b.entry.id))
    .slice(0, limit)
    .map(({ entry }) => ({
      id: entry.id,
      name: entry.spec.name,
      category: entry.spec.category,
      status: entry.spec.status,
      summary: entry.spec.summary,
    }));

export const compare = (entries: readonly Entry[]) =>
  entries
    .map(({ spec }) =>
      [
        `## ${spec.name}`,
        spec.summary,
        `Use it when:\n${spec.useWhen.map((item) => `- ${item}`).join("\n")}`,
        `Do not use it when:\n${spec.doNotUseWhen.map((item) => `- ${item}`).join("\n")}`,
      ].join("\n\n"),
    )
    .join("\n\n");

export const notInReact = ({ spec }: Entry) =>
  `${spec.name} has no React version yet. Only Solid has it.`;

export interface PlanNode {
  component: string;
  props?: Record<string, unknown> | undefined;
  children?: PlanNode[] | undefined;
}

export interface Finding {
  path: string;
  severity: "error" | "note";
  message: string;
}

const passThrough = /^(?:on[A-Z]|aria-|data-)|^(?:class|className|id|style|children|ref)$/;

const distance = (a: string, b: string) => {
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (const [i, left] of [...a].entries()) {
    const current = [i + 1];
    for (const [j, right] of [...b].entries()) {
      current.push(
        Math.min(
          (previous[j + 1] ?? 0) + 1,
          (current[j] ?? 0) + 1,
          (previous[j] ?? 0) + (left === right ? 0 : 1),
        ),
      );
    }
    previous = current;
  }
  return previous[b.length] ?? 0;
};

export const closest = (catalog: readonly Entry[], name: string) => {
  const key = name.toLowerCase();
  const near = catalog
    .map((entry) => ({
      name: entry.spec.name,
      distance: distance(key, entry.spec.name.toLowerCase()),
    }))
    .filter((candidate) => candidate.distance <= 2)
    .toSorted((a, b) => a.distance - b.distance)
    .map((candidate) => candidate.name);
  return near.length > 0 ? near.slice(0, 3) : search(catalog, name, 3).map((hit) => hit.name);
};

const stateNames = (spec: ComponentSpec) =>
  Object.keys(spec.state ?? {}).flatMap((name) => {
    const { value, initial } = stateProps(name);
    return [value, initial];
  });

const checkProp = (spec: ComponentSpec, path: string, name: string, value: unknown) => {
  const prop = spec.props[name];
  if (!prop && (passThrough.test(name) || stateNames(spec).includes(name))) return [];
  if (!prop) {
    return {
      path,
      severity: "note",
      message: `${name} is not in ${spec.name}'s spec, so it passes through to the rendered element. Spec props: ${[...Object.keys(spec.props), ...Object.keys(spec.data ?? {})].join(", ") || "none"}.`,
    } satisfies Finding;
  }
  if (prop.type === "boolean") {
    return typeof value === "boolean"
      ? []
      : ({ path, severity: "error", message: `${name} takes true or false.` } satisfies Finding);
  }
  return typeof value === "string" && prop.type.includes(value)
    ? []
    : ({
        path,
        severity: "error",
        message: `${name} takes one of ${prop.type.join(", ")}, not ${JSON.stringify(value)}.`,
      } satisfies Finding);
};

export const checkPlan = (
  catalog: readonly Entry[],
  node: PlanNode,
  path = node.component,
  framework: Framework = "solid",
): Finding[] => {
  const entry = find(catalog, node.component);
  const children = (node.children ?? []).flatMap((child, index) =>
    checkPlan(catalog, child, `${path} > ${child.component}[${index}]`, framework),
  );
  if (!entry) {
    const suggestions = closest(inFramework(catalog, framework), node.component);
    return [
      {
        path,
        severity: "error",
        message: `Culmen has no ${node.component} component.${suggestions.length > 0 ? ` Closest: ${suggestions.join(", ")}.` : ""}`,
      },
      ...children,
    ];
  }
  const { data = {} } = entry.spec;
  const props = Object.entries(node.props ?? {});
  const given = {
    ...(data["children"] && node.children?.length ? { children: node.children } : {}),
    ...Object.fromEntries(props.filter(([name]) => Object.hasOwn(data, name))),
  };
  return [
    ...(entry.examples[framework] === undefined
      ? [{ path, severity: "error", message: notInReact(entry) } satisfies Finding]
      : []),
    ...props
      .filter(([name]) => !Object.hasOwn(data, name))
      .flatMap(([name, value]) => checkProp(entry.spec, path, name, value)),
    ...checkData(data, given).map(({ message }): Finding => ({ path, severity: "error", message })),
    ...children,
  ];
};
