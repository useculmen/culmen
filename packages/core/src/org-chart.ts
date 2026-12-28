import type { TreeItemData } from "@ui-sdk/core/tree";
import { choiceScore, type Choice } from "./choices.ts";

export interface OrgPerson {
  id: string;
  name: string;
  title?: string;
  src?: string;
  managerId?: string;
}

export interface OrgItem<T extends OrgPerson = OrgPerson> extends TreeItemData {
  person: T;
  isStacked: boolean;
  children?: OrgItem<T>[];
}

export interface OrgChartData<T extends OrgPerson = OrgPerson> {
  items: OrgItem<T>[];
  managersOf: (id: string) => string[];
  branchesIn: (id: string) => string[];
}

const uniquePeople = <T extends OrgPerson>(people: readonly T[]) => {
  const known = new Map<string, T>();
  for (const person of people) if (!known.has(person.id)) known.set(person.id, person);
  return known;
};

const managersIn = (people: ReadonlyMap<string, OrgPerson>) => {
  const managers = new Map<string, string>();
  const isAbove = (id: string, start: string) => {
    for (let above: string | undefined = start; above !== undefined; above = managers.get(above))
      if (above === id) return true;
    return false;
  };
  for (const { id, managerId } of people.values())
    if (managerId !== undefined && people.has(managerId) && !isAbove(id, managerId))
      managers.set(id, managerId);
  return managers;
};

export const createOrgChart = <T extends OrgPerson>(people: readonly T[]): OrgChartData<T> => {
  const known = uniquePeople(people);
  const managers = managersIn(known);
  const reports = Map.groupBy(known.values(), ({ id }) => managers.get(id));
  const itemOf = (person: T): OrgItem<T> => {
    const children = reports.get(person.id)?.map(itemOf);
    return {
      value: person.id,
      label: person.name,
      person,
      isStacked: children?.every((item) => item.children === undefined) ?? false,
      ...(children && { children }),
    };
  };
  const branchesIn = (id: string): string[] => {
    const below = reports.get(id);
    return below ? [id, ...below.flatMap((person) => branchesIn(person.id))] : [];
  };
  return {
    items: reports.get(undefined)?.map(itemOf) ?? [],
    branchesIn,
    managersOf: (id) => {
      const found: string[] = [];
      for (let above = managers.get(id); above !== undefined; above = managers.get(above))
        found.unshift(above);
      return found;
    },
  };
};

export const firstOpenManagers = (
  { items, managersOf }: OrgChartData,
  selected: string | null | undefined,
): string[] => {
  const top = items.flatMap(({ value, children }) => (children ? [value] : []));
  return [...new Set([...top, ...(selected == null ? [] : managersOf(selected))])];
};

const mostFound = 100;

export const createPeopleFinder = (
  people: readonly OrgPerson[],
): { items: Choice[]; search?: (text: string) => Promise<Choice[]> } => {
  const choices = [...uniquePeople(people).values()].map(({ id, name, title }) => ({
    value: id,
    label: title ? `${name}, ${title}` : name,
  }));
  if (choices.length <= mostFound) return { items: choices };
  return {
    items: choices.slice(0, mostFound),
    search: async (text) =>
      choices
        .map((choice) => ({ choice, score: choiceScore(choice, text) }))
        .filter(({ score }) => score > 0)
        .toSorted((a, b) => b.score - a.score)
        .slice(0, mostFound)
        .map(({ choice }) => choice),
  };
};
