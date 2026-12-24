export const steps = [{ label: "Your details" }, { label: "Dates" }, { label: "Review" }];

export const answers = [
  ["Name", "Ada Okafor"],
  ["Team", "Platform"],
  ["Dates", "October 14 to October 22, 2026"],
  ["Cover", "Grace will cover the on-call rota."],
  ["Documents", "travel-booking.pdf"],
];

export const teams = ["Design", "Platform", "Support"] as const;

export const questions = {
  name: "Full name",
  email: "Work email",
  team: "Team",
  firstDay: "First day",
  lastDay: "Last day",
  cover: "Cover",
} as const;

export type Answer = keyof typeof questions;

export const fields = Object.keys(questions) as Answer[];

export const questionsOf: readonly (readonly Answer[])[] = [
  ["name", "email", "team"],
  ["firstDay", "lastDay", "cover"],
  [],
];

export const problemWith = (given: Record<Answer, string>, field: Answer) => {
  const value = given[field].trim();
  if (value === "") return `${questions[field]} is missing`;
  if (field === "email" && !/^\S+@\S+$/.test(value)) return "Work email needs an @";
  if (field === "lastDay" && value < given.firstDay) return "Last day is before the first day";
  return undefined;
};
