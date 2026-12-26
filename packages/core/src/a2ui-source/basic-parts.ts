import { parseMarkdown, type MarkdownInline } from "../markdown.ts";
import { sourceLink } from "../sources.ts";
import { stateProps } from "../spec.ts";
import { a2uiIcon, a2uiMediaUrl, type A2uiMediaKind } from "../adapters/a2ui.ts";
import {
  isRecord,
  toA2uiBoolean,
  toA2uiDay,
  toA2uiText,
  toA2uiTime,
} from "../adapters/a2ui-values.ts";
import { textsOf } from "../adapters/a2ui-page.ts";
import { Unsupported, type Expression } from "./data.ts";
import { print, printCall, printMarkup, type Attribute, type Markup, quote } from "./code.ts";
import {
  attribute,
  contentOf,
  element,
  invalid,
  isDynamic,
  literal,
  orEmpty,
  split,
  type Draw,
  type Part,
  type Writer,
} from "./writer.ts";

export const originsOf = (urls: readonly string[], kind: A2uiMediaKind) => {
  const origins = [
    ...new Set(urls.flatMap((url) => (URL.canParse(url) ? [new URL(url).origin] : []))),
  ];
  if (!urls.every((url) => a2uiMediaUrl(url, kind, origins) === url))
    throw new Unsupported("loads from an address that has no origin");
  return origins;
};

const isTexts = (value: unknown) =>
  Array.isArray(value) && value.every((item) => typeof item === "string");

const flexParts: Readonly<Record<string, string>> = { Row: "row", Column: "column" };

const buttonVariants: Readonly<Record<string, string>> = { primary: "solid", borderless: "ghost" };

const imageVariants = new Set(["icon", "avatar", "smallFeature", "largeFeature", "header"]);

const inlineTags = { strong: "strong", emphasis: "em", delete: "del" } as const;

export const basicParts = (writer: Writer): Readonly<Record<string, Draw>> => {
  const {
    accessible,
    attempt,
    attributesOf,
    booleanOf,
    boundTo,
    checksOf,
    childrenOf,
    component,
    fixedProp,
    fixedText,
    handlerOf,
    helper,
    keyOf,
    media,
    notes,
    numberOf,
    partsOf,
    pressOf,
    problemOf,
    read,
    sample,
    shownIn,
    styled,
    target,
    templateOf,
    textAt,
    textOf,
    use,
    useDialog,
  } = writer;
  const group = (part: Part): (Attribute | undefined)[] => {
    const label = accessible(part, "label");
    return label ? [{ name: "role", text: "group" }, attribute("aria-label", orEmpty(label))] : [];
  };

  const flex =
    (name: string) =>
    (part: Part): Markup[] => [
      element(
        "div",
        [styled(name), ...group(part), fixedText(part, "justify"), fixedText(part, "align")],
        childrenOf(part.raw["children"], part),
      ),
    ];

  const inlines = (
    items: readonly MarkdownInline[],
    expressions: readonly Expression[],
  ): Markup[] =>
    items.flatMap((item): Markup[] => {
      switch (item.type) {
        case "text":
          return split(item.text, expressions);
        case "math":
          return split(item.source, expressions);
        case "code":
          return [element("code", [], split(item.text, expressions))];
        case "strong":
        case "emphasis":
        case "delete":
          return [element(inlineTags[item.type], [], inlines(item.children, expressions))];
        case "link": {
          const inner = inlines(item.children, expressions);
          if (item.href === null) return inner;
          if (expressions.length > 0 && /\uE000|%EE%80%80/.test(item.href))
            throw new Unsupported("fills in the address of a link");
          return [element("a", [{ name: "href", text: item.href }], inner)];
        }
        case "break":
          return [element("br", [])];
        case "mention":
        case "citation":
          return [
            element(
              "span",
              [{ name: target.className, text: "culmen-markdown__mention" }],
              split(item.label, expressions),
            ),
          ];
      }
    });

  const shapeOf = (items: readonly MarkdownInline[]): string =>
    items
      .map((item) => {
        if ("children" in item) return `${item.type}(${shapeOf(item.children)})`;
        return item.type;
      })
      .join()
      .replaceAll(/text(?:,text)+/g, "text");

  const kindOf = (source: string) => {
    const [first, ...others] = parseMarkdown(source);
    if (first === undefined) return "empty";
    if (others.length > 0 || !("children" in first) || first.type === "quote") return "block";
    const shape = shapeOf(first.children);
    return first.type === "heading" ? `h${first.level} ${shape}` : shape;
  };

  const textPart = (part: Part): Markup[] => {
    const { raw, node, scope } = part;
    const variant: Attribute = {
      name: "data-variant",
      text: fixedProp(part, "variant") === "caption" ? "caption" : "body",
    };
    const shown = toA2uiText(node?.props["text"]);
    const line = (source: string, expressions: readonly Expression[]) => {
      const [first, ...others] = parseMarkdown(source);
      if (first === undefined) return element("span", [styled("text"), variant]);
      if (others.length > 0) return undefined;
      if (first.type !== "heading" && first.type !== "paragraph" && first.type !== "text")
        return undefined;
      return element(
        first.type === "heading" ? `h${first.level}` : "span",
        [styled("text"), variant],
        inlines(first.children, expressions),
      );
    };
    const block = (expression: Expression) =>
      element(
        component("Markdown"),
        [styled("text"), variant],
        [
          expression.code.startsWith('"')
            ? { text: JSON.parse(expression.code) as string }
            : { code: expression.code },
        ],
      );
    const texts = shownIn(part, "text").map(toA2uiText);
    const asBlock = (expression: Expression) => {
      if (!texts.every((source) => kindOf(source) === "block"))
        notes.push(`${raw.component} ${part.id}: its text can hold Markdown, so it is a block.`);
      return [block(expression)];
    };
    return attempt(
      part,
      "its text",
      () => {
        const given = raw["text"];
        const args =
          isRecord(given) && given["@call"] === "formatString" ? given["args"] : undefined;
        if (isRecord(args)) {
          const { filled, expressions } = partsOf(args["value"], scope);
          const wanted = kindOf(filled);
          if (wanted !== "block" && texts.every((source) => kindOf(source) === wanted))
            return [line(filled, expressions)!];
          return asBlock(templateOf(args["value"], scope));
        }
        const text = textOf(given, scope)!;
        if (!isDynamic(given)) return [line(toA2uiText(given), []) ?? block(text)];
        if (texts.every((source) => ["empty", "text"].includes(kindOf(source))))
          return [element("span", [styled("text"), variant], [{ code: text.code }])];
        return asBlock(text);
      },
      () => [line(shown, []) ?? block(literal(shown))],
    );
  };

  const labelOf = (part: Part): Expression => {
    const label = part.raw["label"];
    if (label === undefined || label === null || label === "")
      return accessible(part, "label") ?? literal("");
    return textAt(part, "label")!;
  };

  const fieldPart = (
    part: Part,
    tag: string,
    entries: readonly (readonly [string, Expression | undefined])[],
    {
      problem,
      state = "value",
      read: readState,
      type,
      written = "value",
      start,
    }: {
      problem: string | undefined;
      state?: string;
      read: () => Expression;
      type: string;
      written?: string | (() => string);
      start?: (value: unknown) => unknown;
    },
    children: readonly Markup[] = [],
  ): Markup => {
    const place = boundTo(part, "value");
    const names = stateProps(state);
    const bound = attempt(
      part,
      "its value",
      () => {
        if (!place) return [[names.initial, readState()] as const];
        sample.write(place.steps, type);
        const change = handlerOf(
          part,
          place.steps,
          problem,
          typeof written === "string" ? written : written(),
          state === "checked" ? "checked" : "value",
        );
        return [[names.value, readState()] as const, [names.change, change] as const];
      },
      () => [[names.initial, start && literal(start(part.node?.props["value"]))] as const],
      "stays in the control",
    );
    const all = new Map(
      [...entries, ...bound].flatMap(([name, expression]) =>
        expression ? [[name, expression] as const] : [],
      ),
    );
    return element(component(tag), attributesOf(all), children);
  };

  const choicePart = (part: Part): Markup[] => {
    const { node } = part;
    const problem = problemOf(part);
    const place = boundTo(part, "value");
    const given = fixedProp(part, "options");
    const options = (Array.isArray(given) ? given : [])
      .filter(isRecord)
      .map((entry) => ({ value: toA2uiText(entry["value"]), label: toA2uiText(entry["label"]) }));
    const shown = textsOf(node?.props["value"]);
    const selected = () => {
      if (!place) return print(shown);
      sample.expect([...place.steps, { item: "", index: "", used: false }], "string");
      const { code } = read(place.steps);
      const values = sample.valuesAt(place.steps);
      if (!values.every((value) => value === undefined || value === null || isTexts(value)))
        return `${helper("textsOf")}(${code})`;
      return values.length > 0 && values.every(isTexts) ? code : `(${code} ?? [])`;
    };
    if (fixedProp(part, "variant") !== "multipleSelection")
      return [
        fieldPart(
          part,
          "RadioGroup",
          [
            ["label", orEmpty(labelOf(part))],
            ["items", literal(options)],
            ["description", accessible(part, "description")],
            ...invalid(problem),
          ],
          {
            problem,
            type: "readonly string[]",
            written: "[value]",
            start: () => shown[0] ?? null,
            read: () =>
              place
                ? { code: `${selected()}[0] ?? null`, types: [], optional: false }
                : literal(shown[0] ?? null),
          },
        ),
      ];
    const toggle = (value: string) => {
      const code = selected();
      return `checked ? [...${code}, ${quote(value)}] : ${code}.filter((item) => item !== ${quote(value)})`;
    };
    return [
      element(
        "fieldset",
        [styled("choices")],
        [
          element("legend", [styled("legend")], contentOf(orEmpty(labelOf(part)))),
          ...options.map(({ value, label }) =>
            fieldPart(
              part,
              "Checkbox",
              [],
              {
                problem,
                state: "checked",
                type: "readonly string[]",
                start: () => shown.includes(value),
                read: () =>
                  place
                    ? {
                        code: `${selected()}.includes(${quote(value)})`,
                        types: [],
                        optional: false,
                      }
                    : literal(shown.includes(value)),
                written: () => toggle(value),
              },
              [{ text: label }],
            ),
          ),
          ...errorText(problem),
        ],
      ),
    ];
  };

  const errorText = (problem: string | undefined): Markup[] =>
    problem === undefined
      ? []
      : [
          {
            code: `${problem} && ${printMarkup(element("p", [styled("error")], [{ code: problem }]))}`,
          },
        ];

  const textState = (part: Part) => () => textOf(part.raw["value"], part.scope)!;

  const help = (part: Part) => ["description", accessible(part, "description")] as const;

  const optionalText = (part: Part, name: string) => {
    const found = textAt(part, name, false);
    return found?.code === '""' ? undefined : found;
  };

  const mediaPart = (
    part: Part,
    kind: A2uiMediaKind,
    label: Expression,
    write: (source: Attribute) => Markup,
  ): Markup[] => {
    const { raw, node } = part;
    const url = toA2uiText(node?.props["url"]);
    const given = textAt(part, "url")!;
    const bound = !given.code.startsWith('"');
    const urls = bound ? shownIn(part, "url").map(toA2uiText) : [url];
    const loaded = urls.filter((source) => a2uiMediaUrl(source, kind, media) !== undefined);
    if (loaded.length > 0)
      return attempt(
        part,
        "its address",
        () => {
          if (!bound) return [write({ name: "src", text: a2uiMediaUrl(url, kind, media)! })];
          const origins = originsOf(loaded, kind);
          if (loaded.length < urls.length)
            notes.push(
              `${raw.component} ${part.id}: an address that the app does not load shows nothing.`,
            );
          use("@culmen/core/adapters/a2ui", "a2uiMediaUrl");
          return [
            write({
              name: "src",
              code: printCall("a2uiMediaUrl", [given.code, quote(kind), print(origins)]),
            }),
          ];
        },
        () => [write({ name: "src", text: a2uiMediaUrl(url, kind, media) ?? "" })],
      );
    notes.push(`${raw.component} ${part.id}: the app does not load its address, so it is a link.`);
    const { href, host } = sourceLink(url);
    const text = label.code === '""' ? literal(href === null ? "" : host) : label;
    return [
      href === null
        ? element("span", [], contentOf(label))
        : element(
            component("Link"),
            [
              bound
                ? { name: "href", code: `${helper("safeUrl")}(${given.code})` }
                : { name: "href", text: href },
              { name: "target", text: "_blank" },
              { name: "rel", text: "noopener noreferrer" },
            ],
            contentOf(text),
          ),
    ];
  };

  const described = (part: Part) =>
    orEmpty(accessible(part, "label") ?? textAt(part, "description") ?? literal(""));

  return {
    Text: textPart,
    ...Object.fromEntries(
      Object.entries(flexParts).map(([name, className]) => [name, flex(className)]),
    ),
    List: (part) => [
      element(
        "div",
        [
          styled("list"),
          ...group(part),
          {
            name: "data-direction",
            text: fixedProp(part, "direction") === "horizontal" ? "horizontal" : "vertical",
          },
          fixedText(part, "align"),
        ],
        childrenOf(part.raw["children"], part),
      ),
    ],
    Card: (part) => [
      element(`${component("Card")}.Root`, [styled("card")], childrenOf(part.raw["child"], part)),
    ],
    Divider: (part) => [
      element(component("Separator"), [
        fixedProp(part, "axis") === "vertical"
          ? { name: "orientation", text: "vertical" }
          : undefined,
      ]),
    ],
    Button: (part) => {
      const checks = checksOf(part);
      const label = accessible(part, "label");
      const description = accessible(part, "description");
      const press = pressOf(part);
      return [
        element(
          component("Button"),
          [
            {
              name: "variant",
              text: buttonVariants[toA2uiText(fixedProp(part, "variant"))] ?? "outline",
            },
            checks === undefined
              ? undefined
              : { name: "disabled", code: `${checks} !== undefined` },
            attribute("aria-label", label && orEmpty(label)),
            attribute("aria-description", description && orEmpty(description)),
            attribute("onClick", press),
          ],
          childrenOf(part.raw["child"], part),
        ),
      ];
    },
    CheckBox: (part) => {
      const problem = problemOf(part);
      const description = accessible(part, "description");
      return [
        fieldPart(
          part,
          "Checkbox",
          [
            ...invalid(problem).slice(0, 1),
            [
              "aria-description",
              problem === undefined
                ? description
                : {
                    code: `[${problem}, ${description?.code ?? '""'}].filter(Boolean).join(" ") || undefined`,
                    types: ["string"],
                    optional: true,
                  },
            ],
          ],
          {
            problem,
            state: "checked",
            type: "boolean",
            start: toA2uiBoolean,
            written: "checked",
            read: () => booleanOf(part.raw["value"], part.scope)!,
          },
          contentOf(textAt(part, "label")!),
        ),
        ...errorText(problem),
      ];
    },
    TextField: (part) => {
      const problem = problemOf(part);
      const variant = fixedProp(part, "variant");
      const long = variant === "longText";
      return [
        fieldPart(
          part,
          long ? "TextArea" : "TextField",
          [
            ["label", orEmpty(labelOf(part))],
            ["type", long ? undefined : literal(variant === "obscured" ? "password" : "text")],
            [target.inputMode, variant === "number" ? literal("decimal") : undefined],
            ["placeholder", optionalText(part, "placeholder")],
            help(part),
            ...invalid(problem),
          ],
          { problem, type: "string", start: toA2uiText, read: textState(part) },
        ),
      ];
    },
    DateTimeInput: (part) => {
      const problem = problemOf(part);
      const date = fixedProp(part, "enableDate") === true;
      const time = fixedProp(part, "enableTime") === true;
      const isMoment = date && time;
      const valid = isMoment ? toA2uiText : time ? toA2uiTime : toA2uiDay;
      const limit = (name: string) => {
        const found = optionalText(part, name);
        if (!found?.code.startsWith('"')) return found;
        const value = valid(JSON.parse(found.code));
        return value ? { ...found, code: JSON.stringify(value) } : undefined;
      };
      const entries = (type?: Expression) =>
        [
          ["label", orEmpty(labelOf(part))],
          ["type", type],
          ["min", limit("min")],
          ["max", limit("max")],
          help(part),
          ...invalid(problem),
        ] as const;
      const readText = textState(part);
      if (isMoment)
        return [
          fieldPart(part, "TextField", entries(literal("datetime-local")), {
            problem,
            type: "string",
            start: toA2uiText,
            read: readText,
          }),
        ];
      const start = (value: unknown) => valid(value) ?? null;
      return [
        fieldPart(part, time ? "TimeField" : "DatePicker", entries(), {
          problem,
          type: "string",
          start,
          written: 'value ?? ""',
          read: () => {
            const { code } = readText();
            if (code.startsWith('"')) return literal(start(JSON.parse(code)));
            const text = /^[\w.]+$/.test(code) ? code : `(${code})`;
            return { code: `${text} || null`, types: [], optional: false };
          },
        }),
      ];
    },
    Slider: (part) => {
      const { raw, node, scope } = part;
      const problem = problemOf(part);
      const limit = (name: string, otherwise: number) => {
        const value = node?.props[name];
        return typeof value === "number" && Number.isFinite(value) ? value : otherwise;
      };
      const numberAt = (name: string, otherwise: number) =>
        attempt(
          part,
          `its ${name}`,
          () => numberOf(raw[name], scope, true, otherwise),
          () => literal(limit(name, otherwise)),
        );
      const [min, max, steps] = [limit("min", 0), limit("max", 100), limit("steps", 0)];
      if (steps >= 1 && [raw["min"], raw["max"], raw["steps"]].some(isDynamic))
        notes.push(`${raw.component} ${part.id}: its step is fixed.`);
      return [
        fieldPart(
          part,
          "Slider",
          [
            ["label", orEmpty(labelOf(part))],
            ["min", numberAt("min", 0)],
            ["max", numberAt("max", 100)],
            ["step", steps >= 1 && max > min ? literal((max - min) / steps) : undefined],
            help(part),
            ...invalid(problem),
          ],
          {
            problem,
            type: "number",
            start: () => limit("value", 0),
            read: () => numberOf(raw["value"], scope, true)!,
          },
        ),
      ];
    },
    Icon: (part) => {
      const name = fixedProp(part, "name");
      const label = accessible(part, "label");
      const icon = a2uiIcon(name);
      if (icon !== undefined)
        return [
          element(component("Icon"), [
            { name: "icon", text: icon },
            { name: "size", text: "lg" },
            label ? attribute("label", orEmpty(label)) : { name: "decorative", code: "true" },
          ]),
        ];
      const path = isRecord(name) ? name["svgPath"] : undefined;
      return [
        element(
          "svg",
          [
            styled("icon"),
            { name: "viewBox", text: "0 0 24 24" },
            ...(label
              ? [{ name: "role", text: "img" }, attribute("aria-label", orEmpty(label))]
              : [{ name: "aria-hidden", text: "true" }]),
            typeof name === "string" ? { name: "data-icon", text: name } : undefined,
          ],
          [element("path", [typeof path === "string" ? { name: "d", text: path } : undefined])],
        ),
      ];
    },
    Image: (part) => {
      const label = described(part);
      const variant = toA2uiText(fixedProp(part, "variant"));
      const fit = fixedProp(part, "fit");
      return mediaPart(part, "image", label, (source) =>
        element("img", [
          styled("image"),
          source,
          attribute("alt", label),
          { name: "data-fit", text: typeof fit === "string" ? fit : "fill" },
          { name: "data-variant", text: imageVariants.has(variant) ? variant : "mediumFeature" },
        ]),
      );
    },
    Video: (part) => {
      const label = accessible(part, "label");
      const poster = a2uiMediaUrl(fixedProp(part, "posterUrl"), "image", media);
      return mediaPart(part, "video", label ? orEmpty(label) : literal(""), (source) =>
        element("video", [
          styled("video"),
          source,
          poster === undefined ? undefined : { name: "poster", text: poster },
          attribute("aria-label", label && orEmpty(label)),
          { name: "controls", code: "true" },
        ]),
      );
    },
    AudioPlayer: (part) => {
      const label = optionalText(part, "description");
      return mediaPart(part, "audio", described(part), (source) =>
        element("audio", [
          styled("audio"),
          source,
          attribute("aria-label", label && orEmpty(label)),
          { name: "controls", code: "true" },
        ]),
      );
    },
    Tabs: (part) => {
      const tabs = (Array.isArray(part.raw["tabs"]) ? part.raw["tabs"] : []).filter(isRecord);
      const name = component("Tabs");
      const shown = part.node?.props["tabs"];
      const titleOf = (tab: Readonly<Record<string, unknown>>, index: number) =>
        attempt(
          part,
          "the title of a tab",
          () => textOf(tab["title"], part.scope)!,
          () => {
            const found: unknown = Array.isArray(shown) ? shown[index] : undefined;
            return literal(toA2uiText(isRecord(found) ? found["title"] : undefined));
          },
        );
      return [
        element(
          `${name}.Root`,
          [styled("tabs"), { name: "defaultValue", text: "0" }],
          [
            element(
              `${name}.List`,
              [attribute("aria-label", orEmpty(accessible(part, "label") ?? literal("")))],
              tabs.map((tab, index) =>
                element(
                  `${name}.Tab`,
                  [{ name: "value", text: String(index) }],
                  contentOf(titleOf(tab, index)),
                ),
              ),
            ),
            ...tabs.map((tab, index) =>
              element(
                `${name}.Panel`,
                [{ name: "value", text: String(index) }],
                childrenOf(tab["child"], part),
              ),
            ),
          ],
        ),
      ];
    },
    Modal: (part) => {
      useDialog();
      const key = keyOf(part);
      const label = accessible(part, "label");
      const name = component("Dialog");
      return [
        element(
          "span",
          [
            styled("trigger"),
            { name: "onClick", code: `() => setOpenDialogs((open) => [...open, ${key}])` },
          ],
          childrenOf(part.raw["trigger"], part),
        ),
        element(
          `${name}.Root`,
          [
            { name: "open", code: `${target.read("openDialogs")}.includes(${key})` },
            {
              name: "onOpenChange",
              code: `() => setOpenDialogs((open) => ${helper("closeDialog")}(open, ${key}))`,
            },
          ],
          [
            element(
              `${name}.Content`,
              [attribute("aria-label", label && orEmpty(label))],
              childrenOf(part.raw["content"], part),
            ),
          ],
        ),
      ];
    },
    ChoicePicker: choicePart,
  };
};
