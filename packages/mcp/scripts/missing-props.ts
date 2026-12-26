import { declaringId, describeProp, frameworks } from "../src/api.ts";
import { loadCatalog, type Entry } from "../src/catalog.ts";

interface Missing {
  type: string;
  parts: Set<string>;
}

export const missingProps = (catalog: readonly Entry[]) => {
  const missing = new Map<string, Map<string, Missing>>();
  for (const entry of catalog)
    for (const framework of frameworks)
      for (const part of entry.api[framework] ?? [])
        for (const prop of part.props) {
          const owner = catalog.find(({ id }) => id === declaringId(prop));
          if (prop.declared === undefined || describeProp(prop, entry.spec, owner?.spec)) continue;
          const { id } = owner ?? entry;
          const props = missing.get(id) ?? new Map<string, Missing>();
          const known = props.get(prop.name) ?? { type: prop.type, parts: new Set() };
          known.parts.add(part.name);
          missing.set(id, props.set(prop.name, known));
        }
  return missing;
};

if (import.meta.main)
  for (const [id, props] of missingProps(await loadCatalog())) {
    console.log(`\npackages/core/src/specs/${id}.ts`);
    for (const [name, { type, parts }] of props)
      console.log(`  ${name}: ${type}  (${[...parts].join(", ")})`);
  }
