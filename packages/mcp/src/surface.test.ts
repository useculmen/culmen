import { execFile } from "node:child_process";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { a2uiSurfaceFixture } from "@culmen/conformance/a2ui-fixtures";
import { a2uiPages } from "@culmen/conformance/a2ui-pages";
import { expect, test } from "vitest";
import { exportSurface } from "./surface.ts";

const packages = new URL("../../", import.meta.url);

const typeCheck = async (
  framework: "solid" | "react",
  pages: readonly { name: string; code: string }[],
) => {
  const folder = new URL(`${framework}/node_modules/.a2ui-pages/`, packages);
  await rm(folder, { recursive: true, force: true });
  await mkdir(folder, { recursive: true });
  const project = framework === "solid" ? "../../../../tsconfig.json" : "../../tsconfig.json";
  await Promise.all([
    ...pages.map(({ name, code }) => writeFile(new URL(`${name}.tsx`, folder), code)),
    writeFile(
      new URL("tsconfig.json", folder),
      JSON.stringify({
        extends: project,
        compilerOptions: { paths: { [`@culmen/${framework}/*`]: ["../../src/*/index.ts"] } },
        include: ["*.tsx"],
        exclude: [],
      }),
    ),
  ]);
  return new Promise<string>((resolve) => {
    const tsc = fileURLToPath(new URL("../node_modules/.bin/tsc", packages));
    execFile(tsc, ["-p", fileURLToPath(folder)], (error, stdout, stderr) =>
      resolve(error ? stdout + stderr || error.message : ""),
    );
  });
};

test("writes Solid pages that pass the type check", { timeout: 60_000 }, async () => {
  expect(await typeCheck("solid", a2uiPages("solid"))).toBe("");
});

test("writes React pages that pass the type check", { timeout: 60_000 }, async () => {
  expect(await typeCheck("react", a2uiPages("react"))).toBe("");
});

const { components, data, catalogId } = a2uiSurfaceFixture;

const create = (surfaceId: string) => ({
  version: "1.0",
  createSurface: { surfaceId, catalogId, components: Object.values(components), dataModel: data },
});

test("turns the messages of an agent into a page", () => {
  const { code, notes } = exportSurface([], {
    messages: [
      create("booking"),
      { version: "1.0", updateDataModel: { surfaceId: "booking", path: "/name", value: "Mona" } },
    ],
    framework: "solid",
    name: "table form",
  });
  expect(notes).toEqual([]);
  expect(code).toMatchInlineSnapshot(`
    "import "@culmen/css/a2ui-surface.css";
    import { Button } from "@culmen/solid/button";
    import { Card } from "@culmen/solid/card";
    import { Checkbox } from "@culmen/solid/checkbox";
    import { TextField } from "@culmen/solid/text-field";

    export interface TableFormData {
      name: string;
      updates: boolean;
    }

    export const tableFormData: TableFormData = { name: "Mona", updates: true };

    export interface TableFormProps {
      data: TableFormData;
      onDataChange: (data: TableFormData) => void;
      onBook: (context: { name: string }) => void;
    }

    export function TableForm(props: TableFormProps) {
      return (
        <div class="culmen-a2ui-surface">
          <Card.Root class="culmen-a2ui-surface__card">
            <div class="culmen-a2ui-surface__column">
              <h3 class="culmen-a2ui-surface__text" data-variant="body">Book a table</h3>
              <TextField
                label="Name"
                type="text"
                value={props.data.name}
                onValueChange={(value) => props.onDataChange({ ...props.data, name: value })}
              />
              <Checkbox
                checked={props.data.updates}
                onCheckedChange={(checked) => props.onDataChange({ ...props.data, updates: checked })}
              >
                Send me updates
              </Checkbox>
              <div class="culmen-a2ui-surface__row" data-justify="end">
                <Button variant="solid" onClick={() => props.onBook({ name: props.data.name })}>
                  <span class="culmen-a2ui-surface__text" data-variant="body">Book</span>
                </Button>
              </div>
            </div>
          </Card.Root>
        </div>
      );
    }
    "
  `);
});

const read = (messages: unknown[], surfaceId?: string) =>
  exportSurface([], { messages, framework: "react", surfaceId }).problem;

test("says which message is wrong, and which surfaces there are", () => {
  expect(read([create("a"), { version: "1.0", hello: {} }])).toContain("Message 2 is not valid.");
  const oneBad = [
    { id: "b-1", component: "Text" },
    { id: "root", component: "Text" },
  ];
  expect(
    read([
      create("a"),
      { version: "1.0", updateComponents: { surfaceId: "a", components: oneBad } },
    ]),
  ).toBe(
    "Message 2 is not valid. id must start with a letter or underscore and hold only letters, digits and underscores.",
  );
  expect(read([create("a"), create("b")])).toBe("Name one surface in surfaceId. There is a, b.");
  expect(read([create("a"), create("b")], "b")).toBeUndefined();
});
