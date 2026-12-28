import type { OrgPerson } from "@culmen/core";

export const orgPeople: readonly OrgPerson[] = [
  { id: "ada", name: "Ada Reyes", title: "Chief executive" },
  { id: "ben", name: "Ben Ito", title: "Head of engineering", managerId: "ada" },
  { id: "cal", name: "Cal Okoye", title: "Head of design", managerId: "ada" },
  { id: "dia", name: "Dia Novak", title: "Head of operations", managerId: "ada" },
  { id: "eli", name: "Eli Park", title: "Platform lead", managerId: "ben" },
  { id: "fay", name: "Fay Lund", title: "Mobile lead", managerId: "ben" },
  { id: "gus", name: "Gus Marin", title: "Platform engineer", managerId: "eli" },
  { id: "hana", name: "Hana Sato", title: "Platform engineer", managerId: "eli" },
  { id: "ivo", name: "Ivo Petrov", title: "Database engineer", managerId: "eli" },
  { id: "jun", name: "Jun Costa", title: "Mobile engineer", managerId: "fay" },
  { id: "kai", name: "Kai Berg", title: "Mobile engineer", managerId: "fay" },
  { id: "lea", name: "Lea Moreau", title: "Product designer", managerId: "cal" },
  { id: "max", name: "Max Osei", title: "Researcher", managerId: "cal" },
  { id: "nia", name: "Nia Walsh", title: "Office manager", managerId: "dia" },
  { id: "oto", name: "Oto Lindqvist", title: "Payroll specialist", managerId: "dia" },
];

const roles = ["Engineer", "Designer", "Analyst", "Support specialist"];

export const manyPeople = (count: number): OrgPerson[] =>
  Array.from({ length: count }, (_, index) => ({
    id: `${index}`,
    name: `Person ${index}`,
    title: roles[index % roles.length]!,
    ...(index > 0 && { managerId: `${Math.floor((index - 1) / 6)}` }),
  }));
