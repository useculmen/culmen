import { describe, expect, test } from "vitest";
import { checkAction, checkData, type DataValues } from "../../contract.ts";
import {
  eventSpan,
  moveEvent,
  readTime,
  resourceActions,
  scheduleActions,
  scheduleData,
  writeTime,
  type EventMoveRequest,
  type ScheduledEvent,
} from "./index.ts";

const berlin = { timeZone: "Europe/Berlin" };
const at = (value: string) => Date.parse(value);

const events: ScheduledEvent[] = [
  { id: "standup", title: "Standup", start: "2027-03-26T09:00", end: "2027-03-26T09:30" },
  {
    id: "call",
    title: "Call",
    start: "2027-03-26T14:00:00Z",
    end: "2027-03-26T15:00:00Z",
    resource: "room-1",
  },
  { id: "fair", title: "Fair", start: "2027-03-26", end: "2027-03-28" },
];

const moved = (request: EventMoveRequest) => {
  const to = moveEvent(events, request, berlin)?.move.to;
  return to && [to.start, to.end, to.resource].filter(Boolean);
};

const night = (start: string, end: string) =>
  moveEvent([{ id: "n", title: "Night", start, end }], { event: "n", start: "2027-10-31" }, berlin)
    ?.move.to;

describe("the events of a calendar", () => {
  test("the data and the actions in the specs are what the engine takes", () => {
    const listed: DataValues<typeof scheduleData>["events"] = events.map(
      ({ except, ...event }) => ({
        ...event,
        ...(except && { except: [...except] }),
      }),
    );
    const typed: ScheduledEvent[] = listed;
    expect(checkData(scheduleData, { events: typed })).toEqual([]);
    const inputs = { event: "call", resource: "room-2" };
    expect(checkAction(resourceActions, "move", inputs)).toEqual([]);
    expect(checkAction(scheduleActions, "move", inputs)).toMatchObject([{ name: "resource" }]);
  });

  test("whole days include the last one, also when the clock changes", () => {
    expect(eventSpan(events[2]!, berlin)).toEqual({
      start: at("2027-03-25T23:00Z"),
      end: at("2027-03-28T22:00Z"),
      allDay: true,
    });
    expect(eventSpan(events[0]!, berlin)).toEqual({
      start: at("2027-03-26T08:00Z"),
      end: at("2027-03-26T08:30Z"),
      allDay: false,
    });
  });

  test("a date with a time, or an end before the start, has no place", () => {
    expect(eventSpan({ start: "2027-03-26", end: "2027-03-26T10:00" })).toBeUndefined();
    expect(eventSpan({ start: "2027-03-26T10:00", end: "2027-03-26T09:00" })).toBeUndefined();
    expect(eventSpan({ start: "soon", end: "later" })).toBeUndefined();
  });

  test("a time is written the way another one is", () => {
    const time = readTime("2027-07-01T09:30", berlin)!;
    expect(writeTime(time, "2027-01-01T00:00", berlin)).toBe("2027-07-01T09:30");
    expect(writeTime(time, "2027-01-01", berlin)).toBe("2027-07-01");
    expect(writeTime(time, "2027-01-01T00:00+01:00", berlin)).toBe("2027-07-01T07:30Z");
    expect(writeTime(time + 5250, "2027-01-01T00:00Z", berlin)).toBe("2027-07-01T07:30:05.250Z");
  });
});

describe("moving an event", () => {
  test("keeps its length, and its clock time when only the day changes", () => {
    expect(moved({ event: "standup", start: "2027-03-26T11:15" })).toEqual([
      "2027-03-26T11:15",
      "2027-03-26T11:45",
    ]);
    expect(moved({ event: "standup", start: "2027-03-29" })).toEqual([
      "2027-03-29T09:00",
      "2027-03-29T09:30",
    ]);
    expect(moved({ event: "call", start: "2027-03-29" })).toEqual([
      "2027-03-29T13:00Z",
      "2027-03-29T14:00Z",
      "room-1",
    ]);
    expect(moved({ event: "fair", start: "2027-04-02" })).toEqual(["2027-04-02", "2027-04-04"]);
  });

  test("keeps its length on the clock where an hour repeats", () => {
    expect(night("2027-10-30T02:45", "2027-10-30T03:15")).toEqual({
      start: "2027-10-31T02:45",
      end: "2027-10-31T03:15",
    });
    expect(night("2027-10-29T23:30Z", "2027-10-30T01:30Z")).toEqual({
      start: "2027-10-30T23:30Z",
      end: "2027-10-31T01:30Z",
    });
  });

  test("changes the end or the resource alone", () => {
    expect(moved({ event: "standup", end: "2027-03-26T10:00" })).toEqual([
      "2027-03-26T09:00",
      "2027-03-26T10:00",
    ]);
    expect(moved({ event: "standup", end: "2027-03-26T09:00Z" })?.at(-1)).toBe("2027-03-26T10:00");
    expect(moved({ event: "call", resource: "room-2" })?.at(-1)).toBe("room-2");
  });

  test("turns a timed event into whole days and back when both ends are given", () => {
    expect(moved({ event: "standup", start: "2027-03-27", end: "2027-03-27" })).toEqual([
      "2027-03-27",
      "2027-03-27",
    ]);
    expect(moved({ event: "fair", start: "2027-03-27T09:00" })).toBeUndefined();
  });

  test("changes nothing for an unknown event, a wrong time or the same place", () => {
    for (const request of [
      { event: "nobody", start: "2027-03-29" },
      { event: "standup" },
      { event: "standup", start: "soon" },
      { event: "standup", end: "2027-03-26T08:00" },
      { event: "standup", start: "2027-03-26T08:00Z" },
    ])
      expect(moveEvent(events, request, berlin)).toBeUndefined();
  });

  test("keeps the events that did not move", () => {
    const result = moveEvent(events, { event: "fair", start: "2027-04-02" });
    expect(result?.events[0]).toBe(events[0]);
    expect(result?.move.from).toEqual({ start: "2027-03-26", end: "2027-03-28" });
  });
});
