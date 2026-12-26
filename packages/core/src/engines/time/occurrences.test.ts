import { describe, expect, test } from "vitest";
import { createChange } from "../../change.ts";
import {
  changeEvents,
  landedEvent,
  moveEvent,
  nextStarts,
  occurrenceId,
  occurrencesIn,
  repeatScopes,
  type EventMoveRequest,
  type RepeatScope,
  type ScheduledEvent,
} from "./index.ts";

const berlin = { timeZone: "Europe/Berlin" };
const newYork = { timeZone: "America/New_York" };

const event = (rest: Partial<ScheduledEvent> & { start: string; end: string }): ScheduledEvent => ({
  id: "a",
  title: "Standup",
  ...rest,
});

const monday = (repeat: string, rest: Partial<ScheduledEvent> = {}) =>
  event({ start: "2027-03-22T09:00", end: "2027-03-22T09:30", repeat, ...rest });

const shown = (
  events: readonly ScheduledEvent[],
  start = "2027-03-01",
  end = "2027-06-30",
  zone = berlin,
) =>
  occurrencesIn(events, { start, end }, zone)
    .map((entry) => `${entry.start.slice(5)} – ${entry.end.slice(entry.end.length > 10 ? 11 : 5)}`)
    .toSorted();

const starts = (events: readonly ScheduledEvent[], start?: string, end?: string) =>
  shown(events, start, end).map((line) => line.split(" ")[0]);

const at = (start: string, rest: Partial<EventMoveRequest> = {}): EventMoveRequest => ({
  event: occurrenceId("a", start),
  ...rest,
});

const occurrenceAt = (
  series: string,
  start: string,
  rest: Partial<EventMoveRequest>,
): EventMoveRequest => ({ event: occurrenceId(series, start), ...rest });

const move = (events: readonly ScheduledEvent[], request: EventMoveRequest, zone = berlin) => {
  const moved = moveEvent(events, request, zone);
  if (!moved) throw new Error("Nothing moved");
  return moved;
};

const daily = (end: string) => [
  event({ start: "2000-01-01T09:00", end: "2000-01-01T10:00", repeat: `FREQ=DAILY${end}` }),
];

const following = (request: EventMoveRequest): EventMoveRequest => ({
  ...request,
  scope: "following",
});

const all = (request: EventMoveRequest): EventMoveRequest => ({ ...request, scope: "all" });

const change = (
  list: readonly ScheduledEvent[],
  wanted: EventMoveRequest,
  onChange?: Parameters<typeof changeEvents>[4],
) => changeEvents(list, wanted, createChange("drag"), berlin, onChange);

const mixed = [monday("FREQ=WEEKLY"), event({ id: "b", start: "2027-03-23", end: "2027-03-23" })];
const wantedMove = at("2027-03-29T09:00", { start: "2027-03-30" });

const land = (scope: RepeatScope, start = "2027-03-30") => {
  const { events: next, move: moved } = move(mixed, { ...wantedMove, start, scope });
  const list = occurrencesIn(next, { start: "2027-03-22", end: "2027-04-04" }, berlin);
  return landedEvent(list, moved, berlin)?.id;
};

const replacing = (id: string, occurrence: string) =>
  event({ id, start: "2027-05-07", end: "2027-05-07", series: "a", occurrence });

const idsOf = (list: readonly ScheduledEvent[]) => list.map(({ id }) => id);

const skippingNight = (rest: Partial<ScheduledEvent> = {}) => [
  event({
    start: "2027-03-26T02:30",
    end: "2027-03-26T03:00",
    repeat: "FREQ=DAILY",
    resource: "ana",
    ...rest,
  }),
];

describe("the occurrences that show", () => {
  test("events that do not repeat pass through as they are", () => {
    const events = [event({ start: "2027-03-22", end: "2027-03-22" })];
    const range = { start: "2027-03-22", end: "2027-03-28" };
    expect(occurrencesIn(events, range, berlin)).toBe(events);
    const both = occurrencesIn([...events, monday("FREQ=DAILY", { id: "b" })], range, berlin);
    expect(both[0]).toBe(events[0]);
    expect(both).toHaveLength(8);
  });

  test("an occurrence is a copy with its own times that names its event", () => {
    const events = [monday("FREQ=WEEKLY", { except: ["2027-04-12T09:00"], tone: "success" })];
    expect(occurrencesIn(events, { start: "2027-03-29", end: "2027-04-18" }, berlin)).toEqual([
      {
        id: "a@2027-03-29T09:00",
        title: "Standup",
        tone: "success",
        start: "2027-03-29T09:00",
        end: "2027-03-29T09:30",
        series: "a",
        occurrence: "2027-03-29T09:00",
      },
      expect.objectContaining({ start: "2027-04-05T09:00" }),
    ]);
  });

  test("a weekly time stays the same on the clock when summer time starts and ends", () => {
    const events = [monday("FREQ=WEEKLY")];
    expect(shown(events, "2027-03-22", "2027-04-04")).toEqual([
      "03-22T09:00 – 09:30",
      "03-29T09:00 – 09:30",
    ]);
    expect(shown(events, "2027-10-25", "2027-11-07")).toEqual([
      "10-25T09:00 – 09:30",
      "11-01T09:00 – 09:30",
    ]);
  });

  test("a time that the clock skips or shows twice happens once, with a length", () => {
    const spring = [
      event({ start: "2027-03-27T02:30", end: "2027-03-27T03:00", repeat: "FREQ=DAILY" }),
    ];
    expect(shown(spring, "2027-03-27", "2027-03-29")).toEqual([
      "03-27T02:30 – 03:00",
      "03-28T03:30 – 04:00",
      "03-29T02:30 – 03:00",
    ]);
    const autumn = [
      event({ start: "2027-10-30T02:30", end: "2027-10-30T03:00", repeat: "FREQ=DAILY" }),
    ];
    expect(shown(autumn, "2027-10-30", "2027-11-01")).toEqual([
      "10-30T02:30 – 03:00",
      "10-31T02:30 – 03:00",
      "11-01T02:30 – 03:00",
    ]);
    const night = [
      event({ start: "2027-03-26T22:00", end: "2027-03-27T06:00", repeat: "FREQ=DAILY" }),
    ];
    expect(shown(night, "2027-03-28", "2027-03-28")).toEqual([
      "03-27T22:00 – 06:00",
      "03-28T22:00 – 06:00",
    ]);
  });

  test("an event with its own zone keeps the clock of that zone", () => {
    const events = [
      event({
        start: "2027-03-02T10:00-05:00",
        end: "2027-03-02T10:30-05:00",
        repeat: "FREQ=WEEKLY",
        ...newYork,
      }),
    ];
    const times = occurrencesIn(events, { start: "2027-03-08", end: "2027-04-04" }, berlin);
    const clock = new Intl.DateTimeFormat("en-GB", {
      ...berlin,
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
    expect(times.map(({ start }) => clock.format(new Date(start)))).toEqual([
      "9, 16:00",
      "16, 15:00",
      "23, 15:00",
      "30, 16:00",
    ]);
    const utc = [
      event({ start: "2027-03-22T09:00Z", end: "2027-03-22T10:00Z", repeat: "FREQ=WEEKLY" }),
    ];
    expect(shown(utc, "2027-03-22", "2027-04-04")).toEqual([
      "03-22T09:00Z – 10:00Z",
      "03-29T09:00Z – 10:00Z",
    ]);
  });

  test("an occurrence that starts before the range shows while it lasts", () => {
    const night = [
      event({ start: "2027-03-01T22:00", end: "2027-03-02T06:00", repeat: "FREQ=WEEKLY" }),
    ];
    expect(shown(night, "2027-03-09", "2027-03-14")).toEqual(["03-08T22:00 – 06:00"]);
    expect(shown(night, "2027-03-10", "2027-03-14")).toEqual([]);
    const trip = [event({ start: "2027-03-01", end: "2027-03-10", repeat: "FREQ=MONTHLY" })];
    expect(shown(trip, "2027-04-10", "2027-04-10")).toEqual(["04-01 – 04-10"]);
    expect(shown(trip, "2027-04-11", "2027-04-30")).toEqual([]);
  });

  test("a moved occurrence hides the one it replaces, also after it left the range", () => {
    const events = [
      monday("FREQ=WEEKLY;COUNT=3"),
      event({
        id: "moved",
        start: "2027-05-05T09:00",
        end: "2027-05-05T09:30",
        series: "a",
        occurrence: "2027-03-29T07:00Z",
      }),
    ];
    expect(starts(events, "2027-03-22", "2027-04-30")).toEqual([
      "03-22T09:00",
      "04-05T09:00",
      "05-05T09:00",
    ]);
  });

  test("left out occurrences count toward COUNT", () => {
    const events = [
      monday("FREQ=WEEKLY;COUNT=3", { except: ["2027-03-22T09:00", "2027-03-29T07:00Z"] }),
    ];
    expect(starts(events)).toEqual(["04-05T09:00"]);
  });

  test("an old daily event makes only the days that show", () => {
    expect(shown(daily(""), "2027-03-01", "2027-04-11")).toHaveLength(42);
    expect(shown(daily(";COUNT=9950"), "2027-03-22", "2027-04-11")).toHaveLength(8);
    expect(
      nextStarts({ start: "2000-01-01", repeat: "FREQ=DAILY;COUNT=9950" }, "2027-03-20", 99).at(-1),
    ).toBe("2027-03-29");
  });

  test("a rule outside the ones it reads shows the event once and does not move", () => {
    const events = [monday("FREQ=HOURLY")];
    expect(occurrencesIn(events, { start: "2027-03-22", end: "2027-03-28" }, berlin)).toEqual(
      events,
    );
    expect(moveEvent(events, { event: "a", start: "2027-03-23" }, berlin)).toBeUndefined();
    expect(moveEvent(events, { event: "a", repeat: "FREQ=DAILY" }, berlin)).toBeUndefined();
  });
});

describe("which occurrences a change can mean", () => {
  const events = [monday("FREQ=WEEKLY")];
  const offered = (request: EventMoveRequest, list = events) => repeatScopes(list, request, berlin);

  test("the first cannot split, and another day in the middle cannot mean all", () => {
    expect(offered(at("2027-03-22T09:00", { start: "2027-03-23" }))).toEqual(["one", "all"]);
    expect(offered(at("2027-03-29T09:00", { start: "2027-03-30" }))).toEqual(["one", "following"]);
    expect(offered(at("2027-03-29T09:00", { start: "2027-03-29T10:00" }))).toEqual([
      "one",
      "following",
      "all",
    ]);
    expect(offered(at("2027-03-29T09:00", { repeat: "FREQ=DAILY" }))).toEqual(["following", "all"]);
    expect(offered(at("2027-03-22T09:00", { repeat: null }))).toEqual(["all"]);
    expect(offered({ event: "a", start: "2027-03-23" })).toEqual(["all"]);
  });

  test("nothing is asked when nothing changes, or when the event does not repeat", () => {
    expect(offered(at("2027-03-29T09:00", { start: "2027-03-29T09:00" }))).toEqual([]);
    expect(offered(at("2027-03-29T09:00", { repeat: "FREQ=WEEKLY;INTERVAL=1" }))).toEqual([]);
    expect(offered(at("2027-03-30T09:00", { start: "2027-03-31" }))).toEqual([]);
    const plain = [event({ start: "2027-03-22", end: "2027-03-22" })];
    expect(offered({ event: "a", start: "2027-03-23" }, plain)).toEqual([]);
  });

  test("a move past another day of the week can only mean this one", () => {
    const list = [
      monday("FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,FR", {
        start: "2027-03-19T09:00",
        end: "2027-03-19T09:30",
      }),
    ];
    const from = at("2027-03-29T09:00");
    expect(offered({ ...from, start: "2027-03-31" }, list)).toEqual(["one", "following"]);
    expect(offered({ ...from, start: "2027-04-03" }, list)).toEqual(["one"]);
    expect(offered({ ...from, start: "2027-03-28" }, list)).toEqual(["one"]);
    expect(offered({ ...from, start: "2027-04-02" }, list)).toEqual(["one"]);
  });

  test("a move onto another day of the rule can only mean this one", () => {
    const list = [
      event({
        start: "2027-03-24T09:00",
        end: "2027-03-24T09:30",
        repeat: "FREQ=WEEKLY;BYDAY=MO,WE",
      }),
    ];
    expect(offered(at("2027-03-24T09:00", { start: "2027-03-22" }), list)).toEqual(["one"]);
    expect(offered(at("2027-03-31T09:00", { start: "2027-03-29" }), list)).toEqual(["one"]);
  });

  test("a move back onto an earlier occurrence cannot split", () => {
    const list = [monday("FREQ=DAILY")];
    expect(offered(at("2027-03-25T09:00", { start: "2027-03-24" }), list)).toEqual(["one"]);
    expect(offered(at("2027-03-25T09:00", { start: "2027-03-20" }), list)).toEqual(["one"]);
    const weekly = [monday("FREQ=WEEKLY")];
    expect(offered(at("2027-03-29T09:00", { start: "2027-03-28" }), weekly)).toEqual([
      "one",
      "following",
    ]);
  });

  test("a first day that the rule does not name moves alone when others would change", () => {
    const list = [monday("FREQ=WEEKLY;BYDAY=TU")];
    expect(offered(at("2027-03-22T09:00", { start: "2027-03-25" }), list)).toEqual(["one"]);
    expect(offered(at("2027-03-22T09:00", { start: "2027-03-21" }), list)).toEqual(["one", "all"]);
  });

  test.each([
    ["FREQ=MONTHLY", "2027-04-22", "2027-04-29"],
    ["FREQ=MONTHLY;BYMONTHDAY=-1", "2027-04-30", "2027-05-30"],
    ["FREQ=YEARLY", "2028-03-22", "2028-02-29"],
    ["FREQ=MONTHLY;BYMONTHDAY=31", "2027-05-31", "2027-06-21"],
    ["FREQ=YEARLY", "2028-02-29", "2028-03-01"],
  ])("%s moved from %s to %s would change which months it skips", (repeat, from, to) => {
    const list = [monday(repeat, { start: `${from}T09:00`, end: `${from}T09:30` })];
    expect(offered(at(`${from}T09:00`, { start: to }), list)).toEqual(["one"]);
  });

  test("a rule written another way is the same rule", () => {
    const list = [monday("FREQ=WEEKLY;UNTIL=20270531", { start: "2027-03-23T09:00" })].map(
      (entry) => ({ ...entry, end: "2027-03-23T09:30" }),
    );
    const request = at("2027-03-30T09:00", { start: "2027-03-30T10:00" });
    for (const repeat of [
      "FREQ=WEEKLY;BYDAY=TU;UNTIL=20270531",
      "FREQ=WEEKLY;UNTIL=20270531T215959Z",
    ]) {
      expect(offered({ ...request, repeat }, list)).toEqual(["one", "following", "all"]);
      expect(moveEvent(list, at("2027-03-30T09:00", { repeat }), berlin)).toBeUndefined();
    }
    const fortnight = [
      monday("FREQ=WEEKLY;INTERVAL=2;BYDAY=TU;WKST=SU", {
        start: "2027-03-23T09:00",
        end: "2027-03-23T09:30",
      }),
    ];
    const same = { repeat: "FREQ=WEEKLY;INTERVAL=2" };
    expect(moveEvent(fortnight, at("2027-04-06T09:00", same), berlin)).toBeUndefined();
  });
});

describe("an event that cannot be expanded in full", () => {
  test.each(["UNTIL=99991231T235959Z", "UNTIL=99991231"])("%s runs to the last day", (end) => {
    const events = [monday(`FREQ=WEEKLY;${end}`)];
    expect(starts(events, "2027-03-22", "2027-03-30")).toEqual(["03-22T09:00", "03-29T09:00"]);
    expect(nextStarts(events[0]!, "2027-03-23", 1, berlin)).toEqual(["2027-03-29T09:00"]);
    const zoned = [monday(`FREQ=WEEKLY;${end}`, berlin)];
    const moved = move(zoned, all(at("2027-03-29T09:00", { start: "2027-03-29T10:00" })));
    expect(starts(moved.events, "2027-03-22", "2027-03-30")).toEqual([
      "03-22T10:00",
      "03-29T10:00",
    ]);
  });

  test("a zone that is not known shows the event once, and it does not move", () => {
    const events = [monday("FREQ=WEEKLY", { timeZone: "W. Europe Standard Time" })];
    const range = { start: "2027-03-22", end: "2027-04-30" };
    expect(occurrencesIn(events, range, berlin)).toEqual(events);
    expect(nextStarts(events[0]!, "2027-03-01", 9, berlin)).toEqual(["2027-03-22T09:00"]);
    expect(moveEvent(events, { event: "a", start: "2027-03-23" }, berlin)).toBeUndefined();
    expect(moveEvent(events, at("2027-03-29T09:00", { start: "2027-03-30" }), berlin)).toBe(
      undefined,
    );
  });
});

describe("a clock time that summer time skips", () => {
  const skipped = at("2027-03-28T03:30", { resource: "ben" });
  const week = ["2027-03-27", "2027-03-30"] as const;

  test("stays the time of the event when the start does not change", () => {
    const split = move(skippingNight(), following(skipped));
    expect(split.events[1]).toMatchObject({ start: "2027-03-28T02:30", end: "2027-03-28T03:00" });
    expect(shown(split.events, ...week)).toEqual([
      "03-27T02:30 – 03:00",
      "03-28T03:30 – 04:00",
      "03-29T02:30 – 03:00",
      "03-30T02:30 – 03:00",
    ]);
    expect(move(skippingNight(), all(skipped)).events).toEqual([
      { ...skippingNight()[0], resource: "ben" },
    ]);
    const again = all(occurrenceAt(split.events[1]!.id, "2027-03-28T03:30", { resource: "cy" }));
    expect(move(split.events, again).events[1]).toMatchObject({
      start: "2027-03-28T02:30",
      end: "2027-03-28T03:00",
      resource: "cy",
    });
    const longer = all(at("2027-03-28T03:30", { end: "2027-03-28T04:30" }));
    expect(move(skippingNight(), longer).events[0]).toMatchObject({
      start: "2027-03-26T02:30",
      end: "2027-03-26T03:30",
    });
    expect(
      move(skippingNight(), following(at("2027-03-28T03:30", { end: "2027-03-28T04:30" })))
        .events[1],
    ).toMatchObject({ start: "2027-03-28T02:30", end: "2027-03-28T03:30" });
  });

  test("cannot start a split when the event cannot write it", () => {
    const events = skippingNight({
      start: "2027-03-26T01:30Z",
      end: "2027-03-26T02:00Z",
      timeZone: "Europe/Berlin",
    });
    expect(repeatScopes(events, at("2027-03-28T01:30Z", { resource: "ben" }), berlin)).toEqual([
      "one",
      "all",
    ]);
  });
});

describe("a change to this one", () => {
  test("adds one event and leaves the repeating one as it is", () => {
    const events = [monday("FREQ=WEEKLY;COUNT=4", { resource: "ana" })];
    const result = move(
      events,
      at("2027-03-29T09:00", { start: "2027-03-31T11:00", scope: "one" }),
    );
    expect(result.events[0]).toBe(events[0]);
    expect(result.events[1]).toEqual({
      id: "a/2027-03-29T09:00",
      title: "Standup",
      resource: "ana",
      start: "2027-03-31T11:00",
      end: "2027-03-31T11:30",
      series: "a",
      occurrence: "2027-03-29T09:00",
    });
    expect(result.move).toEqual({
      event: "a",
      occurrence: "2027-03-29T09:00",
      scope: "one",
      added: "a/2027-03-29T09:00",
      from: { start: "2027-03-29T09:00", end: "2027-03-29T09:30", resource: "ana" },
      to: { start: "2027-03-31T11:00", end: "2027-03-31T11:30", resource: "ana" },
    });
    expect(starts(result.events)).toEqual([
      "03-22T09:00",
      "03-31T11:00",
      "04-05T09:00",
      "04-12T09:00",
    ]);
  });

  test("a moved one moves again without a question, by either name", () => {
    const events = move(
      [monday("FREQ=WEEKLY;COUNT=3")],
      at("2027-03-29T09:00", { start: "2027-03-31", scope: "one" }),
    ).events;
    for (const request of [{ event: "a/2027-03-29T09:00" }, at("2027-03-29T09:00")]) {
      expect(repeatScopes(events, { ...request, start: "2027-04-01" }, berlin)).toEqual([]);
      const again = move(events, { ...request, start: "2027-04-01" });
      expect(again.events).toHaveLength(2);
      expect(again.move.event).toBe("a/2027-03-29T09:00");
      expect(starts(again.events)).toEqual(["03-22T09:00", "04-01T09:00", "04-05T09:00"]);
    }
  });

  test("an id that is taken gets another", () => {
    const events = [
      monday("FREQ=WEEKLY"),
      event({ id: "a/2027-03-29T09:00", start: "2027-03-22", end: "2027-03-22" }),
    ];
    const { move: moved } = move(
      events,
      at("2027-03-29T09:00", { start: "2027-03-30", scope: "one" }),
    );
    expect(moved.added).toBe("a/2027-03-29T09:00/2");
  });
});

describe("a change to this and later ones", () => {
  test("ten times split at the fourth into three and seven", () => {
    const events = [monday("FREQ=WEEKLY;COUNT=10")];
    const result = move(events, following(at("2027-04-12T09:00", { start: "2027-04-13T10:00" })));
    expect(result.events.map(({ id, start, repeat }) => [id, start, repeat])).toEqual([
      ["a", "2027-03-22T09:00", "FREQ=WEEKLY;COUNT=3"],
      ["a/2027-04-12T09:00", "2027-04-13T10:00", "FREQ=WEEKLY;COUNT=7"],
    ]);
    expect(starts(result.events)).toEqual([
      "03-22T09:00",
      "03-29T09:00",
      "04-05T09:00",
      "04-13T10:00",
      "04-20T10:00",
      "04-27T10:00",
      "05-04T10:00",
      "05-11T10:00",
      "05-18T10:00",
      "05-25T10:00",
    ]);
  });

  test("later exceptions and moved ones go to the new event, and earlier ones stay", () => {
    const events = [
      monday("FREQ=WEEKLY;UNTIL=20270531T070000Z", {
        except: ["2027-03-29T09:00", "2027-04-26T09:00"],
      }),
      event({
        id: "m1",
        start: "2027-04-07",
        end: "2027-04-07",
        series: "a",
        occurrence: "2027-04-05T09:00",
      }),
      event({
        id: "m2",
        start: "2027-05-07",
        end: "2027-05-07",
        series: "a",
        occurrence: "2027-05-03T09:00",
      }),
    ];
    const result = move(events, following(at("2027-04-12T09:00", { start: "2027-04-13T10:00" })));
    const id = "a/2027-04-12T09:00";
    expect(result.events).toEqual([
      expect.objectContaining({
        id: "a",
        repeat: "FREQ=WEEKLY;UNTIL=20270411",
        except: ["2027-03-29T09:00"],
      }),
      expect.objectContaining({
        id,
        repeat: "FREQ=WEEKLY;UNTIL=20270601",
        except: ["2027-04-27T10:00"],
      }),
      expect.objectContaining({ id: "m1", series: "a", occurrence: "2027-04-05T09:00" }),
      expect.objectContaining({ id: "m2", series: id, occurrence: "2027-05-04T10:00" }),
    ]);
    expect(starts(result.events)).toEqual([
      "03-22T09:00",
      "04-07",
      "04-13T10:00",
      "04-20T10:00",
      "05-07",
      "05-11T10:00",
      "05-18T10:00",
      "05-25T10:00",
      "06-01T10:00",
    ]);
  });

  test.each([
    ["FREQ=WEEKLY;BYDAY=MO,TH", "2027-03-29", "2027-03-30", "FREQ=WEEKLY;BYDAY=TU,TH"],
    ["FREQ=MONTHLY;BYMONTHDAY=22", "2027-04-22", "2027-04-28", "FREQ=MONTHLY;BYMONTHDAY=28"],
    ["FREQ=MONTHLY;BYDAY=4MO", "2027-04-26", "2027-04-20", "FREQ=MONTHLY;BYDAY=3TU"],
    ["FREQ=MONTHLY;BYDAY=4MO", "2027-04-26", "2027-04-30", "FREQ=MONTHLY;BYDAY=-1FR"],
    ["FREQ=MONTHLY", "2027-04-22", "2027-04-23", "FREQ=MONTHLY"],
    [
      "FREQ=YEARLY;BYMONTH=3;BYMONTHDAY=22",
      "2028-03-22",
      "2028-04-01",
      "FREQ=YEARLY;BYMONTH=4;BYMONTHDAY=1",
    ],
  ])("%s follows its day from %s to %s", (repeat, from, to, expected) => {
    const result = move([monday(repeat)], following(at(`${from}T09:00`, { start: to })));
    expect(result.events[1]).toMatchObject({ start: `${to}T09:00`, repeat: expected });
  });

  test("a split without a zone of its own ends on a date for every viewer", () => {
    const events = [monday("FREQ=DAILY", { start: "2027-03-22T07:00", end: "2027-03-22T08:00" })];
    const result = move(events, following(at("2027-03-25T07:00", { start: "2027-03-25T23:00" })));
    for (const timeZone of ["Asia/Tokyo", "Europe/Berlin", "America/New_York"])
      expect(
        shown(result.events, "2027-03-23", "2027-03-26", { timeZone }).map((line) =>
          line.slice(0, 11),
        ),
      ).toEqual(["03-23T07:00", "03-24T07:00", "03-25T23:00", "03-26T23:00"]);
  });

  test("a rule from the form ends on a date when the event has no zone", () => {
    const events = [monday("FREQ=WEEKLY")];
    const repeat = "FREQ=DAILY;UNTIL=20270402T215959Z";
    const result = move(events, following(at("2027-03-29T09:00", { repeat })));
    expect(result.events[1]).toMatchObject({ repeat: "FREQ=DAILY;UNTIL=20270402" });
    const zoned = [monday("FREQ=WEEKLY", berlin)];
    expect(move(zoned, following(at("2027-03-29T09:00", { repeat }))).events[1]).toMatchObject({
      repeat,
    });
  });

  test("stopping the repeat removes what had replaced the ones it stops", () => {
    const events = [
      monday("FREQ=WEEKLY"),
      replacing("earlier", "2027-03-29T09:00"),
      replacing("here", "2027-04-05T09:00"),
      replacing("later", "2027-04-19T09:00"),
    ];
    const stop = at("2027-04-12T09:00", { repeat: null });
    expect(idsOf(move(events, following(stop)).events)).toEqual([
      "a",
      "a/2027-04-12T09:00",
      "earlier",
      "here",
    ]);
    expect(idsOf(move(events, all(stop)).events)).toEqual(["a"]);
  });

  test("a new rule starts here, and stopping it leaves the earlier ones", () => {
    const events = [monday("FREQ=WEEKLY;COUNT=6")];
    const split = move(events, following(at("2027-04-05T09:00", { repeat: "FREQ=DAILY;COUNT=6" })));
    expect(split.events[1]).toMatchObject({ repeat: "FREQ=DAILY;COUNT=4" });
    expect(split.move).toMatchObject({
      from: { repeat: "FREQ=WEEKLY;COUNT=6" },
      to: { repeat: "FREQ=DAILY;COUNT=6" },
    });
    const stopped = move(events, following(at("2027-04-05T09:00", { repeat: null })));
    expect(stopped.events[1]).not.toHaveProperty("repeat");
    expect(starts(stopped.events)).toEqual(["03-22T09:00", "03-29T09:00", "04-05T09:00"]);
  });
});

describe("a change to all of them", () => {
  test("a new clock time moves the whole event, its exceptions and what replaced one", () => {
    const events = [
      monday("FREQ=WEEKLY;UNTIL=20270419T070000Z", { except: ["2027-04-05T09:00"] }),
      event({
        id: "m",
        start: "2027-04-14",
        end: "2027-04-14",
        series: "a",
        occurrence: "2027-04-12T09:00",
      }),
    ];
    const request = { start: "2027-03-29T14:00", end: "2027-03-29T15:00" };
    const result = move(events, all(at("2027-03-29T09:00", request)));
    expect(result.events).toEqual([
      {
        id: "a",
        title: "Standup",
        start: "2027-03-22T14:00",
        end: "2027-03-22T15:00",
        repeat: "FREQ=WEEKLY;UNTIL=20270419",
        except: ["2027-04-05T14:00"],
      },
      expect.objectContaining({ series: "a", occurrence: "2027-04-12T14:00", start: "2027-04-14" }),
    ]);
    expect(starts(result.events)).toEqual(["03-22T14:00", "03-29T14:00", "04-14", "04-19T14:00"]);
  });

  test("the first one takes the others to its new day", () => {
    const events = [monday("FREQ=WEEKLY;BYDAY=MO,TH;COUNT=4", { except: ["2027-03-29T09:00"] })];
    const result = move(events, all(at("2027-03-22T09:00", { start: "2027-03-23" })));
    expect(result.events[0]).toMatchObject({
      start: "2027-03-23T09:00",
      repeat: "FREQ=WEEKLY;BYDAY=TU,TH;COUNT=4",
      except: ["2027-03-30T09:00"],
    });
    expect(starts(result.events)).toEqual(["03-23T09:00", "03-25T09:00", "04-01T09:00"]);
    expect(move(events, { event: "a", start: "2027-03-23" }).events).toEqual(result.events);
  });

  test("another owner changes nothing else", () => {
    const events = [monday("FREQ=WEEKLY;UNTIL=20270419T070000Z", { resource: "ana" })];
    const result = move(events, all(at("2027-03-29T09:00", { resource: "ben" })));
    expect(result.events).toEqual([{ ...events[0], resource: "ben" }]);
  });

  test("a rule set on a later one means the days that it names", () => {
    const events = [monday("FREQ=WEEKLY;BYDAY=MO,TH")];
    const result = move(events, all(at("2027-03-25T09:00", { repeat: "FREQ=WEEKLY" })));
    expect(result.events[0]).toMatchObject({
      start: "2027-03-25T09:00",
      repeat: "FREQ=WEEKLY;BYDAY=TH",
    });
    const stopped = move(events, all(at("2027-04-01T09:00", { repeat: "" })));
    expect(stopped.events).toEqual([event({ start: "2027-04-01T09:00", end: "2027-04-01T09:30" })]);
  });

  test("a plain event starts to repeat", () => {
    const events = [event({ start: "2027-03-22", end: "2027-03-22" })];
    const result = move(events, { event: "a", repeat: "FREQ=WEEKLY;COUNT=2" });
    expect(result.move).toEqual({
      event: "a",
      from: { start: "2027-03-22", end: "2027-03-22" },
      to: { start: "2027-03-22", end: "2027-03-22", repeat: "FREQ=WEEKLY;COUNT=2" },
    });
    expect(starts(result.events)).toEqual(["03-22", "03-29"]);
  });

  test("an event on another clock keeps that clock", () => {
    const events = [
      event({
        start: "2027-03-02T15:00Z",
        end: "2027-03-02T15:30Z",
        repeat: "FREQ=WEEKLY",
        ...newYork,
      }),
    ];
    const result = move(events, all(at("2027-03-16T14:00Z", { start: "2027-03-16T16:00" })));
    expect(result.events[0]).toMatchObject({ start: "2027-03-02T16:00Z" });
    expect(shown(result.events, "2027-03-02", "2027-03-16")).toEqual([
      "03-02T16:00Z – 16:30Z",
      "03-09T16:00Z – 16:30Z",
      "03-16T15:00Z – 15:30Z",
    ]);
  });
});

describe("one change for the app", () => {
  test("a question comes first, and the app hears nothing until it is answered", () => {
    let calls = 0;
    const count = () => {
      calls += 1;
    };
    const asked = change(mixed, wantedMove, count);
    expect(asked).toEqual({
      answer: "asks",
      events: mixed,
      question: { request: wantedMove, scopes: ["one", "following"] },
    });
    expect(calls).toBe(0);
    const answer = (scope: RepeatScope) =>
      change(mixed, { ...asked.question!.request, scope }, count);
    expect(answer("one").answer).toBe("moved");
    expect(answer("all").answer).toBe("same");
    expect(calls).toBe(1);
  });

  test("the app can refuse the answer or ask in turn", () => {
    const wanted = { ...wantedMove, scope: "one" as const };
    expect(change(mixed, wanted, (_next, details) => details.cancel())).toMatchObject({
      answer: "refused",
      events: mixed,
    });
    expect(change(mixed, wanted, (_next, details) => details.ask())).toMatchObject({
      answer: "asks",
      events: mixed,
    });
  });

  test("a change that the app took back is not in the next one", () => {
    change(mixed, { ...wantedMove, scope: "following" });
    const next = change(mixed, { event: "b", start: "2027-03-24" });
    expect(next.events[0]).toBe(mixed[0]);
    expect(next.events).toHaveLength(2);
  });

  test("the occurrence that landed is found in what shows", () => {
    expect(land("one")).toBe("a/2027-03-29T09:00");
    expect(land("following")).toBe("a/2027-03-29T09:00@2027-03-30T09:00");
    expect(land("all", "2027-03-29T11:00")).toBe("a@2027-03-29T11:00");
  });
});
