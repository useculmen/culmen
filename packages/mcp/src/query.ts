import { checkData, type DataSpec } from "@culmen/core";
import { declaringId, isIconType, type Part, type PartProp } from "./api.ts";
import { find, inFramework, type Entry, type Framework } from "./catalog.ts";
import { sinceIn } from "./docs.ts";
import { isIcon, searchIcons } from "./icons.ts";

const split = (text: string) =>
  text
    .replaceAll(/([a-z])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .match(/[a-z0-9]+/g) ?? [];

const stem = (word: string) => (word.length > 3 ? word.replace(/(?<!s)s$/, "") : word);

const words = (text: string) => split(text).map(stem);

const fillers = new Set(
  words("a an and by for from i in is it my need of or some that the their this to want with"),
);

const meaningful = (all: readonly string[]) => all.filter((word) => !fillers.has(word));

const runsOf = (name: readonly string[]) =>
  new Set(
    name.flatMap((_, start) =>
      name.slice(start).map((__, length) => name.slice(start, start + length + 1).join("")),
    ),
  );

const indexOf = ({ id, spec }: Entry) => {
  const name = words(id);
  const phrases = (spec.searchWords ?? []).map(words);
  return {
    whole: name.join(""),
    name: ` ${name.join(" ")} `,
    runs: runsOf(name),
    phrases: new Set(phrases.flatMap((phrase) => [phrase.join(""), meaningful(phrase).join("")])),
    known: new Set(phrases.flat()),
    text: new Set(words([spec.summary, ...(spec.behavior ?? []), ...spec.useWhen].join(" "))),
  };
};

type Index = ReturnType<typeof indexOf>;

const indexes = new WeakMap<Entry, Index>();

const readIndex = (entry: Entry) => {
  const index = indexes.get(entry) ?? indexOf(entry);
  indexes.set(entry, index);
  return index;
};

const mentions = ({ runs, known, text }: Index, term: string) =>
  runs.has(term) || known.has(term) || text.has(term);

export const unknownWords = (catalog: readonly Entry[], query: string) => {
  const all = catalog.map(readIndex);
  return [...new Set(split(query))].filter((word) => {
    const term = stem(word);
    return (
      !fillers.has(term) && !all.some((index) => mentions(index, term) || index.phrases.has(term))
    );
  });
};

const weights = { phrase: 60, run: 40, wholeName: 4, name: 10, known: 8, text: 3 };

const scoresOf = (all: readonly Index[], query: string) => {
  const asked = words(query);
  const terms = meaningful(asked);
  const phrase = asked.join("");
  const joined = terms.join("");
  const spaced = ` ${terms.join(" ")} `;
  const rarities = Array.from(new Set(terms), (term) => {
    const users = all.filter((index) => mentions(index, term)).length;
    return [term, 1 - Math.log(users + 1) / Math.log(all.length + 1)] as const;
  });
  return all.map(({ whole, name, runs, phrases, known, text }) => {
    if (whole === phrase || whole === joined) return Infinity;
    if (joined === "") return 0;
    return (
      (phrases.has(phrase) || phrases.has(joined) ? weights.phrase : 0) +
      (runs.has(joined) ? weights.run : 0) +
      (spaced.includes(name) ? weights.wholeName : 0) +
      rarities.reduce(
        (sum, [term, rarity]) =>
          sum +
          rarity *
            ((runs.has(term) ? weights.name : 0) +
              (known.has(term) ? weights.known : 0) +
              (text.has(term) ? weights.text : 0)),
        0,
      )
    );
  });
};

export const search = (
  catalog: readonly Entry[],
  query: string,
  limit = 5,
  framework: Framework = "solid",
) => {
  const scores = scoresOf(catalog.map(readIndex), query);
  return catalog
    .map((entry, index) => ({ entry, score: scores[index] ?? 0 }))
    .filter((hit) => hit.score > 0)
    .toSorted((a, b) =>
      a.score === b.score ? a.entry.id.localeCompare(b.entry.id) : b.score - a.score,
    )
    .slice(0, limit)
    .map(({ entry }) => ({
      id: entry.id,
      name: entry.spec.name,
      category: entry.spec.category,
      status: entry.spec.status,
      since: sinceIn(framework, entry.spec.since),
      summary: entry.spec.summary,
    }));
};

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

interface Place {
  entry: Entry;
  name: string;
  parts: readonly Part[];
  bare: boolean;
  props: Record<string, unknown>;
}

const placeOf = (
  catalog: readonly Entry[],
  { component: name, props = {} }: PlanNode,
  framework: Framework,
): Place | undefined => {
  const entry = find(catalog, name);
  if (!entry) return undefined;
  const all = entry.api[framework] ?? [];
  const [, inner] = name.split(".");
  const full = inner === undefined ? entry.spec.name : `${entry.spec.name}.${inner}`;
  const exact = all.filter((part) => part.name.toLowerCase() === full.toLowerCase());
  const bare = exact.length === 0 && inner === undefined;
  return { entry, name: exact[0]?.name ?? full, parts: bare ? all : exact, bare, props };
};

const isOuter = ({ entry, name, bare }: Place) =>
  bare || name === entry.spec.name || name === `${entry.spec.name}.Root`;

const isWhole = ({ entry, name, bare }: Place) => bare || name === entry.spec.name;

const controlElements = new Set(["a", "button"]);

const controlRoles = new Set([
  "button",
  "checkbox",
  "combobox",
  "link",
  "listbox",
  "radiogroup",
  "slider",
  "switch",
  "textbox",
]);

const isControlElement = (place: Place) => {
  const { entry, name, parts, props } = place;
  if (isWhole(place)) return controlElements.has(entry.spec.parts["root"]?.element ?? "");
  const inner = name.slice(name.indexOf(".") + 1);
  const element = entry.spec.parts[`${inner[0]?.toLowerCase()}${inner.slice(1)}`]?.element;
  if (element && controlElements.has(element)) return true;
  if (element === "input") return false;
  const attributes = parts[0]?.attributes?.map((attribute) => attribute.toLowerCase()) ?? [];
  return attributes.includes("href")
    ? props["href"] !== undefined
    : attributes.includes("formaction") && !attributes.includes("checked");
};

const isControl = (place: Place) =>
  isControlElement(place) || (isWhole(place) && controlRoles.has(place.entry.spec.a11y.role));

const holderOf = ({ api, spec }: Entry, framework: Framework) =>
  [`${spec.name}.Provider`, `${spec.name}.Root`].find((name) =>
    api[framework]?.some((part) => part.name === name),
  );

const simple: Readonly<Record<string, (value: unknown) => boolean>> = {
  string: (value) => typeof value === "string",
  number: (value) => typeof value === "number",
  boolean: (value) => typeof value === "boolean",
  true: (value) => value === true,
  false: (value) => value === false,
  null: (value) => value === null,
  IconSource: (value) => typeof value !== "string" || isIcon(value),
  "string[]": (value) =>
    Array.isArray(value) && value.every((item: unknown) => typeof item === "string"),
  "number[]": (value) =>
    Array.isArray(value) && value.every((item: unknown) => typeof item === "number"),
};

const verdicts = (type: string, value: unknown) =>
  type.split(" | ").map((each) => {
    const known = each.replace(/^readonly /, "");
    if (/^"[^"]*"$|^-?\d+$/.test(known)) return JSON.stringify(value) === known;
    return simple[known]?.(value);
  });

const fits = (type: string, value: unknown) =>
  verdicts(type, value).some((verdict) => verdict ?? true);

const accepts = (type: string, value: unknown) => verdicts(type, value).includes(true);

const wrongIcon = (name: string, value: unknown) => {
  const near = searchIcons(String(value), 3).map((icon) => icon.name);
  return `${name} takes an icon from @culmen/icons or its name, not ${JSON.stringify(value)}.${near.length > 0 ? ` Closest: ${near.join(", ")}.` : ""}`;
};

const checkValue = (
  catalog: readonly Entry[],
  { entry }: Place,
  prop: PartProp,
  value: unknown,
): string | undefined => {
  const owner = catalog.find(({ id }) => id === declaringId(prop)) ?? entry;
  const look = Object.hasOwn(owner.spec.props, prop.name) ? owner.spec.props[prop.name] : undefined;
  if (fits(prop.type, value)) return undefined;
  if (prop.type === "boolean") return `${prop.name} takes true or false.`;
  if (isIconType(prop)) return wrongIcon(prop.name, value);
  const takes = look && look.type !== "boolean" ? `one of ${look.type.join(", ")}` : prop.type;
  return `${prop.name} takes ${takes}, not ${JSON.stringify(value)}.`;
};

const closestProps = (names: Iterable<string>, name: string) => {
  const key = name.toLowerCase();
  const near = [...new Set(names)]
    .map((each) => {
      const other = each.toLowerCase();
      const isPrefix = other.length > 3 && (key.startsWith(other) || other.startsWith(key));
      return { name: each, distance: Math.min(isPrefix ? 2 : Infinity, distance(key, other)) };
    })
    .toSorted((a, b) => a.distance - b.distance);
  const most = Math.max(1, Math.min(3, Math.floor(name.length / 3)));
  return near
    .filter((candidate) => candidate.distance <= most && candidate.distance === near[0]?.distance)
    .slice(0, 3)
    .map((candidate) => candidate.name);
};

const belongsOn = ({ entry }: Place, name: string, parts: readonly Part[]) => {
  const own = parts.filter(({ props }) =>
    props.some((prop) => prop.name === name && declaringId(prop) === entry.id),
  );
  const names = (own.length > 0 ? own : parts).map((part) => part.name);
  return `${name} belongs on ${names.join(" or ")}.`;
};

const checkProp = (
  catalog: readonly Entry[],
  place: Place,
  framework: Framework,
  name: string,
  value: unknown,
): Omit<Finding, "path">[] => {
  if (name === "key" && framework === "react") return [];
  const takesIt = ({ props, attributes }: Part) =>
    props.some((prop) => prop.name === name) ||
    (attributes !== undefined && (/^(?:aria|data)-/.test(name) || attributes.includes(name)));
  const takers = place.parts.filter(takesIt);
  const declared = takers.flatMap(({ name: part, props }) =>
    props.flatMap((prop) => (prop.name === name ? [{ part, prop }] : [])),
  );
  if (takers.length === 0) {
    const others = (place.entry.api[framework] ?? []).filter(({ props }) =>
      props.some((prop) => prop.name === name),
    );
    if (others.length > 0)
      return [
        {
          severity: "error",
          message: `${place.name} has no ${name}. ${belongsOn(place, name, others)}`,
        },
      ];
    const own = place.parts.flatMap(({ props }) => props.map((prop) => prop.name));
    const near = closestProps(
      [...own, ...place.parts.flatMap(({ attributes }) => attributes ?? [])],
      name,
    );
    const hint =
      near.length > 0
        ? `Closest: ${near.join(", ")}.`
        : `Its props: ${[...new Set(own)].join(", ") || "none"}.`;
    return [{ severity: "error", message: `${place.name} has no ${name} prop. ${hint}` }];
  }
  const problems = declared.map(({ prop }) => checkValue(catalog, place, prop, value));
  const [problem] = problems;
  if (problem !== undefined && !problems.includes(undefined))
    return [{ severity: "error", message: problem }];
  const isOnRoot = takers.some((part) => part.name === `${place.entry.spec.name}.Root`);
  return place.bare && declared.length > 0 && !isOnRoot
    ? [{ severity: "note", message: belongsOn(place, name, takers) }]
    : [];
};

const checkNesting = (
  place: Place,
  outer: readonly Place[],
  framework: Framework,
  isConnected: boolean,
): string[] => {
  const { entry, name } = place;
  const avoided = isOuter(place)
    ? outer.filter(isOuter).find((each) => entry.spec.notInside?.includes(each.entry.spec.name))
    : undefined;
  const around = isControl(place)
    ? outer.findLast((each) => isControlElement(each) && each.props["render"] === undefined)
    : undefined;
  const holder = holderOf(entry, framework);
  const isLoose =
    !place.bare &&
    !isConnected &&
    holder !== undefined &&
    name.includes(".") &&
    name !== holder &&
    !outer.some((each) => each.entry === entry && (each.bare || each.name === holder));
  return [
    ...(avoided ? [`${entry.spec.name} does not go inside ${avoided.entry.spec.name}.`] : []),
    ...(around
      ? [
          `${name} does not go inside ${around.name}, which is a control itself. Put them side by side, or keep one of them.`,
        ]
      : []),
    ...(isLoose ? [`${name} goes inside ${holder}.`] : []),
  ];
};

const textElements = new Set(["button", "h2", "label", "p", "span"]);

const inlineElements = new Set([...textElements, "a", "kbd", "svg", "time"]);

const checkFit = (place: Place, holder: Place | undefined): string[] => {
  if (!holder || !isWhole(holder) || !isOuter(place) || holder.props["as"] !== undefined) return [];
  const { spec } = holder.entry;
  const { name, category, parts } = place.entry.spec;
  const element = parts["root"]?.element;
  return spec.data?.["children"]?.type === "content" &&
    textElements.has(spec.parts["root"]?.element ?? "") &&
    category !== "overlays" &&
    element !== undefined &&
    !inlineElements.has(element)
    ? [`${spec.name} holds text, and ${name} is a block. Put ${name} beside it.`]
    : [];
};

const labelProps = ["aria-label", "aria-labelledby"];

const checkTitle = (
  catalog: readonly Entry[],
  { entry, name, props }: Place,
  children: readonly PlanNode[],
  framework: Framework,
): string[] => {
  const { spec, api } = entry;
  const title = `${spec.name}.Title`;
  const needsName =
    name === `${spec.name}.Content` &&
    spec.a11y.role.endsWith("dialog") &&
    api[framework]?.some((part) => part.name === title);
  if (!needsName || labelProps.some((prop) => props[prop] !== undefined)) return [];
  const isTitled = (nodes: readonly PlanNode[]): boolean =>
    nodes.some((node) => {
      const inner = placeOf(catalog, node, framework);
      if (!inner || inner.name === title) return true;
      return !(inner.entry === entry && isOuter(inner)) && isTitled(node.children ?? []);
    });
  return isTitled(children)
    ? []
    : [`${name} has no name. Add ${title}, or an aria-label when no title shows.`];
};

type Specs = Readonly<Record<string, DataSpec>>;

const inCode = (specs: Specs, isIconProp: (name: string) => boolean): Record<string, DataSpec> =>
  Object.fromEntries(
    Object.entries(specs).map(([name, spec]): [string, DataSpec] => {
      const { holds, required } = spec;
      if (isIconProp(name) || (spec.type === "url" && spec.loads))
        return [name, { type: "string", holds, ...(required && { required }) }];
      return spec.type === "list" && typeof spec.of === "object"
        ? [name, { ...spec, of: inCode(spec.of, () => false) }]
        : [name, spec];
    }),
  );

const isListed = (specs: Specs, [name = "", ...rest]: readonly string[]): boolean => {
  const spec = Object.hasOwn(specs, name) ? specs[name] : undefined;
  if (!spec || rest.length === 0) return spec !== undefined;
  return (
    spec.type === "list" &&
    (spec.of === "row" || (typeof spec.of === "object" && isListed(spec.of, rest)))
  );
};

const valueAt = (values: unknown, path: string) =>
  path
    .split(/[.[\]]+/)
    .filter(Boolean)
    .reduce<unknown>(
      (value, key) =>
        typeof value === "object" && value !== null
          ? (value as Readonly<Record<string, unknown>>)[key]
          : undefined,
      values,
    );

const itemOf = (path: string) => path.slice(0, Math.max(0, path.lastIndexOf(".")));

const checkGiven = (
  specs: Specs,
  given: Record<string, unknown>,
  typesOf: (name: string) => readonly string[],
): Omit<Finding, "path">[] => {
  const problems = checkData(specs, given).map((problem) => ({
    ...problem,
    listed: isListed(specs, problem.name.replaceAll(/\[\d+\]/g, "").split(".")),
  }));
  const ofAnotherKind = new Set(
    problems.flatMap(({ name, listed }) =>
      !listed && name.endsWith("].type") ? [itemOf(name)] : [],
    ),
  );
  return problems.flatMap(({ name, message, listed }): Omit<Finding, "path">[] => {
    const [prop = ""] = name.split("[", 1);
    const value = valueAt(given, name);
    const spec = specs[prop];
    if (ofAnotherKind.has(itemOf(name)) && !name.endsWith("].type")) return [];
    if (
      name === prop &&
      spec?.type !== "url" &&
      value !== undefined &&
      typesOf(name).some((type) => accepts(type, value))
    )
      return [];
    if (
      name !== prop &&
      spec?.type === "list" &&
      spec.of === "row" &&
      !typesOf(prop).some((type) => type.includes("RowValue"))
    )
      return [];
    if (listed) return [{ severity: "error", message }];
    return name.endsWith("].icon") && typeof value === "string" && !isIcon(value)
      ? [{ severity: "error", message: wrongIcon(name, value) }]
      : [
          {
            severity: "note",
            message: `The docs do not list ${name}. Keep it only when the type of ${prop} has it.`,
          },
        ];
  });
};

export const checkPlan = (
  catalog: readonly Entry[],
  node: PlanNode,
  path = node.component,
  framework: Framework = "solid",
  outer: readonly Place[] = [],
): Finding[] => {
  const place = placeOf(catalog, node, framework);
  const children = (node.children ?? []).flatMap((child, index) =>
    checkPlan(
      catalog,
      child,
      `${path} > ${child.component}[${index}]`,
      framework,
      place ? [...outer, place] : outer,
    ),
  );
  const errors = (messages: readonly string[]) =>
    messages.map((message): Finding => ({ path, severity: "error", message }));
  if (!place) {
    const suggestions = closest(inFramework(catalog, framework), node.component);
    return [
      ...errors([
        `Culmen has no ${node.component} component.${suggestions.length > 0 ? ` Closest: ${suggestions.join(", ")}.` : ""}`,
      ]),
      ...children,
    ];
  }
  const { entry } = place;
  if (entry.examples[framework] === undefined) return [...errors([notInReact(entry)]), ...children];
  if (place.parts.length === 0)
    return [
      ...errors([
        `${entry.spec.name} has no ${node.component.split(".")[1]} part. Its parts: ${(entry.api[framework] ?? []).map(({ name }) => name).join(", ")}.`,
      ]),
      ...children,
    ];
  const propsNamed = (name: string) =>
    place.parts.flatMap((part) => part.props.filter((prop) => prop.name === name));
  const isIconProp = (name: string) => propsNamed(name).some(isIconType);
  const data =
    place.bare || place.name === entry.spec.name ? inCode(entry.spec.data ?? {}, isIconProp) : {};
  const props = Object.entries(node.props ?? {});
  const given = {
    ...(data["children"] && node.children?.length ? { children: node.children } : {}),
    ...Object.fromEntries(props.filter(([name]) => Object.hasOwn(data, name))),
  };
  return [
    ...errors(checkNesting(place, outer, framework, node.props?.["controller"] !== undefined)),
    ...errors(checkTitle(catalog, place, node.children ?? [], framework)),
    ...checkFit(place, outer.at(-1)).map((message): Finding => ({
      path,
      severity: "note",
      message,
    })),
    ...props
      .filter(([name]) => !Object.hasOwn(data, name) || isIconProp(name))
      .flatMap(([name, value]) =>
        checkProp(catalog, place, framework, name, value).map((finding): Finding => ({
          path,
          ...finding,
        })),
      ),
    ...checkGiven(data, given, (name) =>
      isIconProp(name) ? [] : propsNamed(name).map(({ type }) => type),
    ).map((finding): Finding => ({ path, ...finding })),
    ...children,
  ];
};
