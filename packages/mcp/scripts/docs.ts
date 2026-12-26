import { cp, mkdir, writeFile } from "node:fs/promises";
import { exampleFile, frameworks, inFramework, loadCatalog } from "../src/catalog.ts";
import { llmsFullTxt } from "../src/docs.ts";
import { readApi } from "./api.ts";
import { writePages } from "./pages.ts";

const out = new URL("../dist/docs/", import.meta.url);
const examples = new URL("../dist/examples/", import.meta.url);
const api = new URL("../dist/api/", import.meta.url);
const apis = { solid: readApi("solid"), react: readApi("react") };
const catalog = await loadCatalog(apis);

await mkdir(api, { recursive: true });

await Promise.all([
  cp(new URL("../skills/culmen/", import.meta.url), new URL("skill/", out), { recursive: true }),
  ...frameworks.map(async (framework) => {
    const folder = framework === "solid" ? out : new URL(`${framework}/`, out);
    const skill = framework === "solid" ? "skill/SKILL.md" : "../skill/SKILL.md";
    await writeFile(new URL(`${framework}.json`, api), JSON.stringify(apis[framework]));
    await writePages(folder, catalog, framework, skill);
    await writeFile(new URL("llms-full.txt", folder), llmsFullTxt(catalog, skill, framework));
    await Promise.all(
      inFramework(catalog, framework).map(({ id }) =>
        cp(exampleFile(id, framework), new URL(`${framework}/${id}.tsx`, examples)),
      ),
    );
  }),
]);
