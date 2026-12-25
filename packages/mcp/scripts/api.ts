import { globSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { SyntaxKind, type Node } from "typescript/ast";
import {
  API,
  SignatureKind,
  SymbolFlags,
  type Checker,
  type Symbol as Member,
  type Type,
} from "typescript/sync";
import type { Api, Framework, Part, PartProp } from "../src/api.ts";

export const packages = join(import.meta.dirname, "../..");

export interface Named {
  name?: { text: string };
  declarationList?: { declarations: readonly Named[] };
}

export const ownerName = (statement: Named): string =>
  statement.name?.text ?? statement.declarationList?.declarations[0]?.name?.text ?? "";

const topLevel = (node: Node): Node =>
  node.parent && node.parent.kind !== SyntaxKind.SourceFile ? topLevel(node.parent) : node;

const isPart = ({ name }: Member) => /^[A-Z]/.test(name);

const isOurs = (path: string) =>
  path.startsWith(`${packages}/`) && !path.includes("/node_modules/");

const isUiSdk = (path: string) => path.includes("/@ui-sdk/");

const firstSentence = (text: string) =>
  /^.*?[.!?](?=\s+[A-Z`]|$)/s.exec(text.trim())?.[0].replaceAll(/\s+/g, " ").replace(/\.$/, "");

const withoutUndefined = (type: string) =>
  type.replace(/ \| undefined$/, "").replace(/^\((\(.*\) => [^|&]*)\)$/, "$1");

const shortest = (checker: Checker, prop: Member, node: Node | undefined) => {
  const inferred = checker.typeToString(checker.getTypeOfSymbol(prop));
  if (inferred.length <= 80) return inferred;
  const written = (node as { type?: Node } | undefined)?.type?.getText().replaceAll(/\s+/g, " ");
  return written && written.length < inferred.length && !written.includes("typeof ")
    ? written.replaceAll(/import\("[^"]+"\)\./g, "")
    : inferred;
};

interface RawPart {
  name: string;
  forms: readonly (readonly Member[])[];
}

const isAttribute = ({ name }: Member) => !/^(?:aria-|data-|prop:)/.test(name);

const isElsewhere = (prop: Member) =>
  !prop.declarations.some(({ path }) => isOurs(path) || isUiSdk(path));

const readParts = (checker: Checker, index: string): RawPart[] => {
  const formsOf = (type: Type) =>
    (type.isUnionType() ? type.getTypes() : [type]).map((form) =>
      checker.getPropertiesOfType(form),
    );
  const read = (name: string, symbol: Member): RawPart[] => {
    const [signature] = checker.getSignaturesOfType(
      checker.getTypeOfSymbol(symbol),
      SignatureKind.Call,
    );
    const [parameter] = signature?.getParameters() ?? [];
    return signature
      ? [
          {
            name,
            forms: parameter
              ? formsOf(checker.getApparentType(checker.getTypeOfSymbol(parameter)))
              : [],
          },
        ]
      : [];
  };
  const module = checker.getSymbolOfSourceFile(index);
  if (!module) throw new Error(`${index} exports nothing`);
  return checker.getExportsOfModule(module).flatMap((exported) => {
    const target =
      exported.flags & SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
    if (!(target.flags & SymbolFlags.Value) || !isPart(exported)) return [];
    return [
      ...read(exported.name, target),
      ...checker
        .getPropertiesOfType(checker.getTypeOfSymbol(target))
        .filter(isPart)
        .flatMap((inner) => read(`${exported.name}.${inner.name}`, inner)),
    ];
  });
};

const readProp = (checker: Checker, prop: Member): PartProp => {
  const ours = prop.declarations.find(({ path }) => isOurs(path));
  const node = (ours ?? prop.declarations[0])?.resolve();
  const type = shortest(checker, prop, node);
  const optional = Boolean(prop.flags & SymbolFlags.Optional);
  const text = ours ? undefined : firstSentence(checker.getDocumentationCommentOfSymbol(prop));
  return {
    name: prop.name,
    type: optional ? withoutUndefined(type) : type,
    ...(!optional && { required: true }),
    ...(ours &&
      node && {
        declared: `${ours.path.slice(packages.length + 1)}#${ownerName(topLevel(node) as Named)}`,
      }),
    ...(text && { text }),
  };
};

const mergeForms = (forms: readonly (readonly PartProp[])[]): PartProp[] =>
  [...Map.groupBy(forms.flat(), ({ name }) => name).values()].map(([first, ...others]) => {
    if (forms.length === 1) return first!;
    const all = [first!, ...others];
    const types = new Set(all.map(({ type }) => type).filter((type) => type !== "undefined"));
    const { required: _, ...prop } = first!;
    return {
      ...prop,
      type: [...types].join(" | "),
      ...(all.length === forms.length &&
        all.every(({ required }) => required) && { required: true }),
    };
  });

const fewestAttributes = 100;

export const readApi = (framework: Framework): Api => {
  const folder = join(packages, framework);
  const api = new API({ cwd: folder });
  try {
    const snapshot = api.createSnapshot({ openProjects: [join(folder, "tsconfig.build.json")] });
    const { checker } = snapshot.getProjects()[0]!;
    const raw = globSync("src/*/index.ts", { cwd: folder })
      .toSorted()
      .map((file) => [basename(dirname(file)), readParts(checker, join(folder, file))] as const);
    const elements = raw.flatMap(([, parts]) =>
      parts.flatMap(({ forms }) => {
        const names = (forms[0] ?? []).filter(isElsewhere).filter(isAttribute);
        return names.length < fewestAttributes ? [] : [names.map(({ name }) => name)];
      }),
    );
    const uses = Map.groupBy(elements.flat(), (name) => name);
    const attributes = [...uses]
      .filter(([, { length }]) => length > elements.length / 2)
      .map(([name]) => name);
    const common = new Set(attributes);
    const seen = new Map<number, PartProp>();
    const read = (member: Member) => {
      const known = seen.get(member.id) ?? readProp(checker, member);
      seen.set(member.id, known);
      return known;
    };
    const isOwn = (member: Member) =>
      member.declarations.some(({ path }) => isOurs(path)) ||
      !(isElsewhere(member) || common.has(member.name) || !isAttribute(member));
    const part = ({ name, forms }: RawPart): Part => {
      const taken = (forms[0] ?? []).filter((member) => isAttribute(member) && !isOwn(member));
      return {
        name,
        props: mergeForms(forms.map((members) => members.filter(isOwn).map(read))),
        ...(taken.length >= fewestAttributes && {
          attributes: taken.flatMap((member) => (common.has(member.name) ? [] : [member.name])),
        }),
      };
    };
    return {
      attributes,
      components: Object.fromEntries(raw.map(([id, parts]) => [id, parts.map(part)])),
    };
  } finally {
    api.close();
  }
};
