import { registerHooks } from "node:module";

registerHooks({
  load: (url, context, nextLoad) => {
    const loaded = nextLoad(url, context);
    const source = String(loaded.source);
    if (!source.startsWith('"use client"')) return loaded;
    const names = new Set(
      Array.from(source.matchAll(/^export (?:function|const|class) (\w+)/gm), ([, name]) => name!),
    );
    for (const [, list = ""] of source.matchAll(/^export \{([^}]*)\}/gm))
      for (const entry of list.split(",")) names.add(entry.trim().split(" as ").at(-1)!);
    names.delete("");
    const refuse = `() => { throw new Error("called on the server") }`;
    return {
      ...loaded,
      source: Array.from(names, (name) => `export const ${name} = ${refuse};`).join("\n"),
    };
  },
});

const failed: string[] = [];
for (const file of process.argv.slice(2))
  await import(file).catch((error: unknown) => failed.push(`${file}: ${String(error)}`));
console.log(JSON.stringify(failed));
