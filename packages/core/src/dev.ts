const pause = 1000;

const waiting = new Set<string>();

const missing = new Set<string>();

const reported = new Set<string>();

let watcher: MutationObserver | undefined;

let timer: ReturnType<typeof setTimeout> | undefined;

const blocks = (selector: string) =>
  selector
    .split(/[\s>+~]+/)
    .map((part) =>
      [...part.matchAll(/\.culmen-([a-z\d]+(?:-[a-z\d]+)*)/g)].map(([, name]) => name!),
    )
    .filter((names) => names.length > 0);

const addStyled = (styled: Set<string>, rules: CSSRuleList) => {
  for (const rule of rules) {
    if (rule instanceof CSSImportRule) {
      if (!rule.styleSheet) throw new Error("not loaded");
      addStyled(styled, rule.styleSheet.cssRules);
    } else if (rule instanceof CSSStyleRule) {
      const selectors = rule.selectorText.split(",").map(blocks);
      for (const [own, other] of selectors) if (!other) own?.forEach((name) => styled.add(name));
      if (selectors.every(({ length }) => length === 0)) addStyled(styled, rule.cssRules);
    } else if (rule instanceof CSSGroupingRule) addStyled(styled, rule.cssRules);
  }
};

const isLoading = () =>
  document.readyState !== "complete" ||
  [...document.querySelectorAll<HTMLLinkElement>('link[rel~="stylesheet"]')].some(
    ({ sheet, disabled }) => !sheet && !disabled,
  );

const readStyled = () => {
  const styled = new Set<string>();
  try {
    for (const { cssRules } of [...document.styleSheets, ...document.adoptedStyleSheets])
      addStyled(styled, cssRules);
  } catch {
    return undefined;
  }
  return styled;
};

const warn = (problem: string, message: string) => {
  if (reported.has(problem)) return;
  reported.add(problem);
  console.warn(`Culmen: ${message}`);
};

const checkRoot = (id: string, element: Element) => {
  if (!getComputedStyle(element).getPropertyValue("--culmen-color-bg-surface"))
    warn(
      "theme",
      'the design tokens are missing. Add this import to your app: import "@culmen/tokens/theme.css";',
    );
  if (!element.closest(".culmen"))
    warn(
      "root",
      `components such as ${id} are outside an element with the class culmen, so they miss the base styles. Put the class on the body or on the root of your app.`,
    );
};

const check = () => {
  timer = undefined;
  const shown = [...waiting].flatMap((id) => {
    const [element] = document.getElementsByClassName(`culmen-${id}`);
    return element ? [{ id, element }] : [];
  });
  if (shown.length === 0) return;
  if (isLoading()) return plan();
  const styled = readStyled();
  if (!styled) return;
  for (const { id, element } of shown) {
    if (!styled.has(id)) {
      if (!missing.has(id)) {
        missing.add(id);
        plan();
        continue;
      }
      warn(
        id,
        `the styles of ${id} are missing. Add this import to your app: import "@culmen/css/${id}.css";`,
      );
    }
    checkRoot(id, element);
    waiting.delete(id);
  }
  if (waiting.size > 0) return;
  watcher?.disconnect();
  watcher = undefined;
};

const plan = () => {
  timer ??= setTimeout(check, pause);
};

export function expectStyles(id: string) {
  if (typeof document === "undefined" || /jsdom|happydom/i.test(navigator.userAgent)) return;
  waiting.add(id);
  if (!watcher) {
    watcher = new MutationObserver(plan);
    watcher.observe(document, { childList: true, subtree: true });
  }
  plan();
}
