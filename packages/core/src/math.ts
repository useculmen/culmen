export interface MathOptions {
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
      displayMode,
      throwOnError: true,
      trust: false,
      maxExpand: 1000,
      maxSize: [50, 500],
    });
    const math = new DOMParser().parseFromString(markup, "text/html").querySelector("math");
    return math && copy(math);
  } catch {
    return null;
  }
};
