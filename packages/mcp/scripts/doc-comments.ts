import { globSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { propText, type ComponentSpec } from "@culmen/core";
import { SyntaxKind, type Node } from "typescript/ast";
import { API } from "typescript/sync";
import { declaringId, describeProp } from "../src/api.ts";
import { loadCatalog, type Framework } from "../src/catalog.ts";
import { ownerName, readApi, type Named } from "./api.ts";

const outputs: Record<Framework, string> = { solid: "dist/source", react: "dist" };

const framework = basename(process.cwd()) as Framework;
if (!Object.hasOwn(outputs, framework)) throw new Error("run this in a framework package");

const output = join(process.cwd(), outputs[framework]);
const catalog = await loadCatalog({ [framework]: readApi(framework) });
const specs = new Map<string, ComponentSpec>(catalog.map(({ id, spec }) => [id, spec]));

const comment = (text: string) =>
  `/** ${text.replaceAll("*/", "*\\/").replace(/(?<![.!?])$/, ".")} */`;

const wanted = new Map<string, Map<string, string>>();
const want = (file: string, name: string, text: string) => {
  const names = wanted.get(file) ?? new Map<string, string>();
  if (!names.has(name)) names.set(name, text);
  wanted.set(file, names);
};

for (const { id, spec, api } of catalog)
  for (const part of api[framework] ?? [])
    for (const prop of part.props) {
      const [source = "", owner] = prop.declared?.split("#") ?? [];
      const text = describeProp(prop, spec, specs.get(declaringId(prop) ?? id));
      if (text && source.startsWith(`${framework}/src/`))
        want(
          source.slice(`${framework}/src/`.length).replace(/\.tsx?$/, ".d.ts"),
          `${owner}.${prop.name}`,
          text,
        );
    }

const lookProps = (spec: ComponentSpec) => {
  const lines = Object.entries(spec.props).map(([name, prop]) => {
    const type =
      prop.type === "boolean"
        ? "boolean"
        : prop.type.map((value) => JSON.stringify(value)).join(" | ");
    return `    ${comment(propText(spec, name) ?? "")}\n    ${/^\w+$/.test(name) ? name : JSON.stringify(name)}?: ${type};\n`;
  });
  return lines.length > 0 ? `{\n${lines.join("")}}` : "{}";
};

const withLookProps = (file: string, text: string) => {
  if (/\binterface [^{]*\bSpecProps</.test(text))
    throw new Error(`${file}: an interface can only extend SpecProps through a type with a name`);
  return text.replaceAll(/\bSpecProps<typeof (\w+)>/g, (_, name: string) => {
    const id = new RegExp(`import type ${name} from "@culmen/core/specs/([a-z0-9-]+)"`).exec(
      text,
    )?.[1];
    const spec = specs.get(id ?? "");
    if (!spec) throw new Error(`${file} uses the props of a spec that it does not import`);
    return lookProps(spec);
  });
};

const api = new API({ cwd: process.cwd() });

const withComments = (file: string, text: string) => {
  const names = wanted.get(file) ?? new Map<string, string>();
  const { summary, name: component } = specs.get(file.split("/")[0] ?? "") ?? {};
  const inserts: [at: number, text: string][] = [];
  const insert = (node: Node, words: string) => inserts.push([node.getStart(), words]);
  const found = new Set<string>();
  const parsed = api.createSourceFile(file, text);
  const owners = parsed.sourceFile.statements.map((statement) => ownerName(statement as Named));
  const keyOf = (owner: string, name: string) =>
    names.has(`${owner}.${name}`)
      ? `${owner}.${name}`
      : [...names.keys()].find((key) => {
          const [declaring = "", prop] = key.split(".");
          return prop === name && !owners.includes(declaring);
        });
  const visit = (node: Node, owner: string) => {
    if (node.kind === SyntaxKind.PropertySignature) {
      const { name } = node as Node & { name: { text: string } };
      const key = keyOf(owner, name.text);
      const words = names.get(key ?? "");
      if (key && words) {
        insert(node, words);
        found.add(key);
        return;
      }
    }
    node.forEachChild((child) => visit(child, owner));
  };
  for (const statement of parsed.sourceFile.statements) {
    const owner = ownerName(statement as Named);
    if (owner === component && summary && !found.has(owner)) {
      insert(statement, summary);
      found.add(owner);
    }
    visit(statement, owner);
  }
  parsed.dispose();
  const lost = [...names.keys()].filter((key) => !found.has(key));
  if (lost.length > 0) throw new Error(`${file} declares no ${lost.join(", ")}`);
  let result = text;
  for (const [at, words] of inserts.toSorted(([a], [b]) => b - a)) {
    const indent = /[ \t]*$/.exec(result.slice(0, at))![0];
    result = `${result.slice(0, at)}${comment(words)}\n${indent}${result.slice(at)}`;
  }
  return result;
};

const files = globSync("**/*.d.ts", { cwd: output });
const gone = [...wanted.keys()].filter((file) => !files.includes(file));
if (gone.length > 0) throw new Error(`the build wrote no ${gone.join(", ")}`);

for (const file of files) {
  const path = join(output, file);
  const text = readFileSync(path, "utf8");
  const described = withComments(file, withLookProps(file, text));
  if (described !== text) writeFileSync(path, described);
}
api.close();
