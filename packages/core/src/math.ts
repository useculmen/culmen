interface MathPiece {
  text: string;
}

interface MacroBody {
  tokens: MathPiece[];
  numArgs: number;
  delimiters?: string[][];
  unexpandable?: boolean;
}

interface MacroContext {
  consumeArgs: (count: number, delimiters?: string[][]) => MathPiece[][];
  pushTokens: (tokens: MathPiece[]) => void;
}

type Macro = string | MacroBody | ((context: MacroContext) => MacroBody);

export interface MathOptions {
  macros: Record<string, Macro>;
  displayMode: boolean;
  throwOnError: true;
  trust: false;
  maxExpand: number;
  maxSize: [number, number];
}

export interface MathRenderer {
  renderToString: (tex: string, options: MathOptions) => string;
}

export type MathLoader = () => Promise<{ default: MathRenderer }>;

const mathNamespace = "http://www.w3.org/1998/Math/MathML";

const longestFormula = 10_000;

const longestMarkup = 500_000;

const expandedLength = (body: MathPiece[], given: MathPiece[][]) =>
  body.reduce((length, { text }, index) => {
    const argument = body[index + 1]?.text === "#" ? given[Number(text) - 1] : undefined;
    return length + (argument?.length ?? 1);
  }, 0);

const boundedMacros = (longest: number): Record<string, Macro> => {
  let left = longest;
  const bounded =
    ({ tokens, numArgs, delimiters }: MacroBody): Macro =>
    (context) => {
      const given = context.consumeArgs(numArgs, delimiters);
      left -= expandedLength(tokens, given);
      if (left < 0) throw new Error("The macros make the formula too long.");
      for (const argument of given.toReversed())
        context.pushTokens([{ text: "}" }, ...argument, { text: "{" }]);
      return { tokens, numArgs };
    };
  const macros: Record<string, Macro> = { "\\cancelto": "{{\\cancel{#2}}^{#1}}" };
  return new Proxy(macros, {
    set(_, name: string, macro: Macro) {
      const isWritten = typeof macro === "object" && !macro.unexpandable;
      macros[name] = isWritten ? bounded(macro) : macro;
      return true;
    },
  });
};

const elements = new Set(
  "math merror mfrac mi mmultiscripts mn mo mover mpadded mphantom mprescripts mroot mrow ms mspace msqrt mstyle msub msubsup msup mtable mtd mtext mtr munder munderover none menclose".split(
    " ",
  ),
);

const attributes = new Set(
  "accent accentunder columnalign columnspan depth display displaystyle fence form height largeop linethickness lspace mathsize mathvariant maxsize minsize movablelimits notation rowspacing rowspan rspace scriptlevel separator stretchy symmetric voffset width".split(
    " ",
  ),
);

const styles =
  /^(?:border(?:-(?:top|right|bottom|left))?-(?:width|style)|(?:padding|margin)-(?:top|right|bottom|left)|width|height|left|right|bottom|position|display|justify-content|text-align|transform|math-depth|font-(?:family|style|weight))$/;

const addresses = /url|image|["'\\]/i;

const marks = new Set(
  "acc cancel downstrike fbox hat-1 hat-2 hat-3 hat-4 jot left prime right small sout tilde-2 tilde-3 tilde-4 upstrike vec xcancel".split(
    " ",
  ),
);

const markOf = (name: string) => {
  const mark = name.replace(/^(?:tml|wbk|chr)-(?:(?:sml|med|lrg)-(?=vec$|acc$))?/, "");
  return marks.has(mark) ? [mark] : [];
};

const copy = (from: Element): Element => {
  if (from.localName === "semantics" && from.firstElementChild) return copy(from.firstElementChild);
  if (from.namespaceURI !== mathNamespace || !elements.has(from.localName))
    throw new Error(`A formula cannot hold <${from.localName}>.`);
  const to = document.createElementNS(mathNamespace, from.localName) as MathMLElement;
  for (const { name, value } of from.attributes)
    if (attributes.has(name)) to.setAttribute(name, value);
  const { style } = from as MathMLElement;
  for (const name of style) {
    const value = style.getPropertyValue(name);
    if (styles.test(name) && !addresses.test(value) && value !== "fixed")
      to.style.setProperty(name, value);
  }
  if (from.localName === "mspace" && from.hasAttribute("mathbackground"))
    to.style.background = "currentColor";
  const found = new Set([...from.classList].flatMap(markOf));
  if (found.size > 0) to.dataset["math"] = [...found].join(" ");
  for (const child of from.childNodes)
    if (child instanceof Element) to.append(copy(child));
    else if (child.nodeType === Node.TEXT_NODE) to.append(child.nodeValue ?? "");
  return to;
};

export const drawMath = (
  renderer: MathRenderer,
  tex: string,
  displayMode: boolean,
): Element | null => {
  if (tex.length > longestFormula) return null;
  try {
    const markup = renderer.renderToString(tex, {
      macros: boundedMacros(longestFormula - tex.length),
      displayMode,
      throwOnError: true,
      trust: false,
      maxExpand: 1000,
      maxSize: [50, 500],
    });
    if (markup.length > longestMarkup) return null;
    const math = new DOMParser().parseFromString(markup, "text/html").querySelector("math");
    if (!math) return null;
    const drawn = copy(math) as MathMLElement;
    const mark = displayMode ? "$$" : "$";
    drawn.dataset["source"] = `${mark}${tex.trim()}${mark}`;
    return drawn;
  } catch {
    return null;
  }
};
