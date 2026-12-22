import { A2uiProblem, toA2uiText } from "./a2ui-values.ts";

const literals: Readonly<Record<string, unknown>> = { true: true, false: false, null: null };

const fail = (): never => {
  throw new A2uiProblem("The template holds an expression that is not valid.");
};

const parse = (template: string, start: number) => {
  let at = start;
  const space = () => {
    while (/\s/.test(template[at] ?? "")) at += 1;
  };
  const eat = (text: string) => {
    space();
    if (!template.startsWith(text, at)) return false;
    at += text.length;
    return true;
  };
  const match = (expression: RegExp) => {
    space();
    expression.lastIndex = at;
    const [found] = expression.exec(template) ?? [];
    at += found?.length ?? 0;
    return found;
  };
  const expression = (depth: number): unknown => {
    if (depth > 100) return fail();
    if (eat("${")) {
      const inner = expression(depth + 1);
      return eat("}") ? inner : fail();
    }
    const quoted = match(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"/suy);
    if (quoted !== undefined) return quoted.slice(1, -1).replaceAll(/\\(.)/gsu, "$1");
    const number = match(/-?\d+(?:\.\d+)?(?=\s*[,)}])/uy);
    if (number !== undefined) return Number(number);
    const name = match(/@?[\p{XID_Start}_]\p{XID_Continue}*(?=\s*\()/uy);
    if (name !== undefined) {
      eat("(");
      const args: Record<string, unknown> = {};
      while (!eat(")")) {
        const key = match(/[\p{XID_Start}_]\p{XID_Continue}*/uy);
        if (key === undefined || !eat(":")) return fail();
        args[key] = expression(depth + 1);
        if (!eat(",") && !/^\s*\)/.test(template.slice(at, at + 20))) return fail();
      }
      return { "@call": name, args };
    }
    const path = match(/[^\s,(){}$'"]+/uy);
    if (path === undefined) return fail();
    return Object.hasOwn(literals, path) ? literals[path] : { "@path": path };
  };
  const value = expression(0);
  if (!eat("}")) return fail();
  return { value, end: at };
};

export const fillA2uiTemplate = (
  template: string,
  evaluate: (expression: unknown) => unknown,
): string => {
  let filled = "";
  let at = 0;
  while (at < template.length) {
    if (template.startsWith("\\${", at)) {
      filled += "${";
      at += 3;
    } else if (template.startsWith("${", at)) {
      const { value, end } = parse(template, at + 2);
      filled += toA2uiText(evaluate(value));
      at = end;
    } else {
      filled += template[at];
      at += 1;
    }
  }
  return filled;
};
