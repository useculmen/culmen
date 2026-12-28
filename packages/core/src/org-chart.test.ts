import { expect, test } from "vitest";
import {
  createOrgChart,
  createPeopleFinder,
  firstOpenManagers,
  type OrgItem,
  type OrgPerson,
} from "./org-chart.ts";

const person = (id: string, managerId?: string): OrgPerson => ({
  id,
  name: id,
  ...(managerId !== undefined && { managerId }),
});

type Shape = string | [string, ...Shape[]];

const shape = ({ value, children }: OrgItem): Shape =>
  children ? [value, ...children.map(shape)] : value;

const shapeOf = (people: OrgPerson[]) => createOrgChart(people).items.map(shape);

test("nests people under their manager in the order given, wherever the manager is listed", () => {
  expect(shapeOf([person("c", "b"), person("b", "a"), person("a"), person("d", "a")])).toEqual([
    ["a", ["b", "c"], "d"],
  ]);
});

test("puts a person whose manager is not in the list at the top", () => {
  expect(shapeOf([person("a", "gone"), person("b", "a")])).toEqual([["a", "b"]]);
});

test("shows everyone once when people report in a circle, to themselves or twice", () => {
  expect(shapeOf([person("a", "b"), person("b", "a"), person("c", "c")])).toEqual([
    ["b", "a"],
    "c",
  ]);
  expect(shapeOf([person("a"), person("b", "a"), person("a", "b")])).toEqual([["a", "b"]]);
});

test("stacks only the reports of a manager that nobody reports to", () => {
  const [top] = createOrgChart([
    person("a"),
    person("b", "a"),
    person("c", "a"),
    person("d", "b"),
  ]).items;
  expect([top!.isStacked, ...top!.children!.map((item) => item.isStacked)]).toEqual([
    false,
    true,
    false,
  ]);
});

test("opens the top and every manager above the selected person", () => {
  const chart = createOrgChart([
    person("a"),
    person("b", "a"),
    person("c", "b"),
    person("d", "c"),
    person("e"),
    person("f", "e"),
  ]);
  expect(firstOpenManagers(chart, null)).toEqual(["a", "e"]);
  expect(firstOpenManagers(chart, "d")).toEqual(["a", "e", "b", "c"]);
  expect(firstOpenManagers(chart, "gone")).toEqual(["a", "e"]);
  expect(chart.branchesIn("b")).toEqual(["b", "c"]);
});

test("finds a person by name and by title, and offers the closest of many", async () => {
  const few = createPeopleFinder([{ ...person("a"), title: "Designer" }, person("b"), person("b")]);
  expect(few).toEqual({
    items: [
      { value: "a", label: "a, Designer" },
      { value: "b", label: "b" },
    ],
  });
  const many = createPeopleFinder(
    Array.from({ length: 3000 }, (_, index) => person(`person ${index}`)),
  );
  expect(many.items).toHaveLength(100);
  expect(await many.search!("person")).toHaveLength(100);
  expect((await many.search!("person 2999"))[0]!.value).toBe("person 2999");
  expect(await many.search!("nobody")).toEqual([]);
});
