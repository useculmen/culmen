import type { ScheduledEvent } from "@culmen/core/engines/time";

export const team = [
  { id: "ada", label: "Ada Okafor" },
  { id: "omar", label: "Omar Haddad" },
  { id: "mona", label: "Mona Castillo" },
  { id: "yuki", label: "Yuki Tanaka" },
];

export const nameOf = (id: string | undefined) =>
  team.find((entry) => entry.id === id)?.label ?? "Not assigned";

const at = (
  id: string,
  title: string,
  day: number,
  from: string,
  to: string,
  resource?: string,
): ScheduledEvent => ({
  id,
  title,
  start: `2027-03-${day}T${from}`,
  end: `2027-03-${day}T${to}`,
  ...(resource !== undefined && { resource }),
});

export const firstEvents: ScheduledEvent[] = [
  at("standup", "Standup", 22, "09:00", "09:30", "ada"),
  at("interview", "Interview", 22, "13:00", "14:00", "omar"),
  at("review", "Design review", 23, "10:00", "11:30", "mona"),
  at("support", "Support shift", 23, "09:00", "13:00", "omar"),
  at("call", "Customer call", 24, "15:00", "16:00", "ada"),
  at("late", "Support shift", 25, "13:00", "17:00"),
  {
    id: "holiday",
    title: "Holiday",
    start: "2027-03-24",
    end: "2027-03-26",
    resource: "yuki",
    tone: "success",
  },
];

export const layouts = ["Calendar", "People"] as const;

export type Layout = (typeof layouts)[number];

export interface Draft {
  start: string;
  end: string;
  resource?: string;
}

export const now = "2027-03-23T10:20";

export const nextDay = (day: string) =>
  new Date(Date.parse(day) + 86_400_000).toISOString().slice(0, 10);
