import { readFile } from "node:fs/promises";
import { McpServer, ResourceNotFoundError, ResourceTemplate } from "@modelcontextprotocol/server";
import * as z from "zod/v4";
import { find, frameworks, inFramework, type Entry, type Framework } from "./catalog.ts";
import { llmsTxt, outline, page, sectionNames } from "./docs.ts";
import { searchIcons } from "./icons.ts";
import { checkPlan, compare, notInReact, search, unknownWords, type PlanNode } from "./query.ts";
import { exportSurface } from "./surface.ts";
import { tokenText, type Token } from "./tokens.ts";

const instructions = (version: string) =>
  [
    "Culmen is a component library for SolidJS 2 and React.",
    `These answers are for Culmen ${version}. All @culmen packages share one version, so when node_modules/@culmen/core/package.json names another, run this server as npx -y @culmen/mcp@<that version> or read the docs in node_modules/@culmen/<framework>/docs instead.`,
    "First find the app's framework in its package.json: @culmen/solid means solid and @culmen/react means react. Every tool that takes framework needs it, and has no default. Then work in this order:",
    "1. search_components with one query for each part of the screen.",
    "2. compare_components when two or more results could fit.",
    "3. get_component without sections for the outline, then with only the sections you need.",
    "4. check_plan on the planned tree before writing code, and fix every error.",
    "5. search_icons with one query for each icon, by what it means.",
    "6. get_tokens for the custom properties to style and theme with.",
    "Read the culmen skill resource once for the rules, and the file it names for your framework for the setup steps.",
  ].join("\n");

const appFramework = z
  .enum(frameworks, {
    error: `Set framework to "solid" when the app's package.json lists @culmen/solid, or to "react" when it lists @culmen/react.`,
  })
  .describe(
    "The framework of the app. Read it from package.json: solid when the app depends on @culmen/solid, react when it depends on @culmen/react.",
  );

const frameworkNames: Record<Framework, string> = { solid: "Solid", react: "React" };

const forFramework = (framework: Framework) =>
  `For ${frameworkNames[framework]}, from @culmen/${framework}.`;

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] });

const data = <T extends Record<string, unknown>>(value: T) => ({
  ...text(JSON.stringify(value)),
  structuredContent: value,
});

const failed = (problem: string) => ({ ...text(problem), isError: true });

const componentSearches = z.object({
  framework: z.enum(frameworks),
  searches: z.array(
    z.object({
      query: z.string(),
      unknownWords: z
        .array(z.string())
        .optional()
        .describe("Words of the query that no component mentions"),
      results: z.array(
        z.object({
          id: z.string(),
          name: z.string(),
          category: z.string(),
          status: z.string(),
          since: z.string(),
          summary: z.string(),
        }),
      ),
    }),
  ),
});

const planFindings = z.object({
  framework: z.enum(frameworks),
  summary: z.string(),
  findings: z.array(
    z.object({
      path: z.string().describe("Where in the plan it is"),
      severity: z.enum(["error", "note"]),
      message: z.string(),
    }),
  ),
});

const iconSearches = z.object({
  searches: z.array(
    z.object({
      query: z.string(),
      results: z.array(
        z.object({
          name: z.string(),
          import: z.string().describe("The name to import from @culmen/icons"),
          means: z.string(),
          area: z.string(),
        }),
      ),
    }),
  ),
});

const planNode: z.ZodType<PlanNode> = z.lazy(() =>
  z.object({
    component: z.string().describe("Component or part, such as Button or Dialog.Content"),
    props: z
      .record(z.string(), z.unknown())
      .optional()
      .describe("Prop values the plan sets, such as a label or a list of items"),
    children: z.array(planNode).optional(),
  }),
);

const missing = (names: readonly string[]) =>
  failed(`Culmen has no component named ${names.join(", ")}. Use search_components to find one.`);

export const createServer = (
  catalog: readonly Entry[],
  tokens: readonly Token[],
  version: string,
) => {
  const server = new McpServer(
    { name: "culmen", version },
    { instructions: instructions(version) },
  );

  server.registerTool(
    "search_components",
    {
      title: "Search components",
      description:
        "Find components for each part of a screen. Send up to 8 queries at once, such as ['date input', 'confirm delete']. unknownWords lists the words of a query that no component mentions. Search once more in other words. If the results still do not fit, Culmen has no such component: compose it from others, or build it with tokens.",
      inputSchema: z.object({
        queries: z.array(z.string().min(1)).min(1).max(8),
        framework: appFramework,
      }),
      outputSchema: componentSearches,
      annotations: { readOnlyHint: true },
    },
    ({ queries, framework }) =>
      data({
        framework,
        searches: queries.map((query) => {
          const components = inFramework(catalog, framework);
          const unknown = unknownWords(components, query);
          return {
            query,
            ...(unknown.length > 0 && { unknownWords: unknown }),
            results: search(components, query, 5, framework),
          };
        }),
      }),
  );

  server.registerTool(
    "get_component",
    {
      title: "Read a component",
      description: `Without sections, returns the outline with each section's size in tokens. With sections, returns those sections as Markdown. Sections: ${sectionNames.join(", ")}.`,
      inputSchema: z.object({
        name: z.string(),
        sections: z.array(z.enum(sectionNames)).optional(),
        framework: appFramework,
      }),
      annotations: { readOnlyHint: true },
    },
    ({ name, sections, framework }) => {
      const entry = find(catalog, name);
      if (!entry) return missing([name]);
      if (entry.examples[framework] === undefined) return text(notInReact(entry));
      return sections
        ? text(`${forFramework(framework)}\n\n${page(catalog, entry, sections, framework)}`)
        : data({ framework, ...outline(catalog, entry, framework) });
    },
  );

  server.registerTool(
    "compare_components",
    {
      title: "Compare components",
      description:
        "Explain when to use each of 2 to 4 components that could fit the same need, such as Dialog, Drawer and Popover.",
      inputSchema: z.object({ names: z.array(z.string()).min(2).max(4), framework: appFramework }),
      annotations: { readOnlyHint: true },
    },
    ({ names, framework }) => {
      const unknown = names.filter((name) => !find(catalog, name));
      if (unknown.length > 0) return missing(unknown);
      const entries = names.flatMap((name) => find(catalog, name) ?? []);
      const lacking = entries.filter(({ examples }) => examples[framework] === undefined);
      return text(
        [forFramework(framework), ...lacking.map(notInReact), compare(entries)].join("\n\n"),
      );
    },
  );

  server.registerTool(
    "check_plan",
    {
      title: "Check a plan",
      description:
        "Check a planned tree of components, their parts and prop values against the published types and the specs before writing code. It also finds dialogs without a name and controls inside controls. Returns errors to fix and notes.",
      inputSchema: z.object({ plan: z.array(planNode).min(1), framework: appFramework }),
      outputSchema: planFindings,
      annotations: { readOnlyHint: true },
    },
    ({ plan, framework }) => {
      const findings = plan.flatMap((node) => checkPlan(catalog, node, undefined, framework));
      const errors = findings.filter(({ severity }) => severity === "error").length;
      const summary =
        findings.length === 0
          ? `No problems found in names, props and nesting for ${frameworkNames[framework]}.`
          : `Errors to fix: ${errors}. Notes: ${findings.length - errors}.`;
      return data({ framework, summary, findings });
    },
  );

  server.registerTool(
    "search_icons",
    {
      title: "Search icons",
      description:
        "Find icons by what they mean, such as ['delete a file', 'human approval']. Send up to 8 queries at once. Import a result from @culmen/icons by its import name, or its filled form from @culmen/icons/filled. For the type of a file, use fileTypeIcon from @culmen/icons instead.",
      inputSchema: z.object({ queries: z.array(z.string().min(1)).min(1).max(8) }),
      outputSchema: iconSearches,
      annotations: { readOnlyHint: true },
    },
    ({ queries }) =>
      data({ searches: queries.map((query) => ({ query, results: searchIcons(query) })) }),
  );

  server.registerTool(
    "get_tokens",
    {
      title: "List tokens",
      description:
        "List design token custom properties by name or by an everyday word, such as 'color accent', 'background', 'spacing' or 'motion'. Every word of the query has to fit. Override them on the .culmen root.",
      inputSchema: z.object({ query: z.string() }),
      annotations: { readOnlyHint: true },
    },
    ({ query }) => text(tokenText(tokens, query)),
  );

  server.registerTool(
    "export_surface",
    {
      title: "Turn an A2UI surface into a page",
      description:
        "Turn an interface that an agent made with A2UI 1.0 into the source of one Solid or React component, with its imports, stylesheets, typed data, a callback for each press and its checks. Send the messages that built the surface, in order. Returns the source and what the page leaves out. It writes no file.",
      inputSchema: z.object({
        messages: z.array(z.record(z.string(), z.unknown())).min(1),
        framework: appFramework,
        surfaceId: z
          .string()
          .optional()
          .describe("Needed when the messages build several surfaces"),
        name: z.string().optional().describe("Name of the component, such as BookingPage"),
        media: z
          .array(z.string())
          .optional()
          .describe(
            "Origins that pictures and media may load from, such as https://cdn.example.com",
          ),
      }),
      annotations: { readOnlyHint: true },
    },
    (input) => {
      const {
        problem,
        code = "",
        notes = [],
      } = exportSurface(
        catalog.map(({ spec }) => spec),
        input,
      );
      if (problem !== undefined) return failed(problem);
      const list = notes.map((note) => `- ${note}`).join("\n");
      return {
        content: [
          code,
          forFramework(input.framework),
          ...(list ? [`What differs from the surface:\n${list}`] : []),
        ].flatMap((part) => text(part).content),
      };
    },
  );

  for (const framework of frameworks) {
    const components = `culmen://${framework === "solid" ? "" : `${framework}/`}components/`;
    server.registerResource(
      framework === "solid" ? "llms" : `${framework}-llms`,
      framework === "solid" ? "culmen://llms.txt" : `culmen://${framework}/llms.txt`,
      { title: `Culmen docs index for ${framework}`, mimeType: "text/markdown" },
      (uri) => ({
        contents: [
          {
            uri: uri.href,
            mimeType: "text/markdown",
            text: llmsTxt(catalog, "culmen://skill/SKILL.md", framework, components),
          },
        ],
      }),
    );
    server.registerResource(
      framework === "solid" ? "component" : `${framework}-component`,
      new ResourceTemplate(`${components}{id}.md`, { list: undefined }),
      { title: `Culmen component page for ${framework}`, mimeType: "text/markdown" },
      (uri, { id }) => {
        const entry = inFramework(catalog, framework).find((candidate) => candidate.id === id);
        if (!entry) throw new ResourceNotFoundError(uri.href);
        return {
          contents: [
            {
              uri: uri.href,
              mimeType: "text/markdown",
              text: page(catalog, entry, undefined, framework),
            },
          ],
        };
      },
    );
  }

  for (const file of ["SKILL.md", ...frameworks.map((framework) => `${framework}.md`)])
    server.registerResource(
      file === "SKILL.md" ? "skill" : `skill-${file}`,
      `culmen://skill/${file}`,
      { title: `Culmen skill, ${file}`, mimeType: "text/markdown" },
      async (uri) => ({
        contents: [
          {
            uri: uri.href,
            mimeType: "text/markdown",
            text: await readFile(new URL(`../skills/culmen/${file}`, import.meta.url), "utf8"),
          },
        ],
      }),
    );

  return server;
};
