import "@culmen/tokens/theme.css";
import { sharedAnnouncer, type FormField, type QuestionAnswer } from "@culmen/core";
import { createMemoryRows, type GridColumn, type RowSource } from "@culmen/core/engines/grid";
import { createPerson, openApp, screenProblems, type Hands, type Person } from "@culmen/test";
import { describe, expect, test } from "vitest";
import { page } from "vitest/browser";

interface Stop {
  id: string;
  place: string;
  nights: number;
  room: string;
}

const items = (...labels: string[]) =>
  labels.map((label) => ({ value: label.toLowerCase(), label }));

const createSource = (): RowSource<Stop> =>
  createMemoryRows({
    rows: Array.from({ length: 200 }, (_, at) => ({
      id: `S-${at + 1}`,
      place: `Place ${at + 1}`,
      nights: 1,
      room: "Single",
    })),
    getRowId: ({ id }) => id,
    validate: ({ key, value }) =>
      key === "nights" && Number(value) < 1 ? "Stay at least one night." : undefined,
  });

const columns: GridColumn<Stop>[] = [
  { key: "id", header: "Stop", width: 6 },
  { key: "place", header: "Place", width: 10, editable: true },
  { key: "nights", header: "Nights", type: "number", width: 6, editable: true },
  { key: "room", header: "Room", width: 8, options: ["Single", "Double"], editable: true },
];

const requestFields: FormField[] = [
  { name: "name", label: "Traveler", type: "text", required: true },
  { name: "window", label: "Window seat", type: "boolean" },
];

const createTrip = () => {
  const given: Record<string, unknown> = {};
  const keep = (name: string) => (value: unknown) => {
    given[name] = value;
  };
  return {
    given,
    props: {
      name: { label: "Name", onValueChange: keep("name") },
      notes: { label: "Notes", onValueChange: keep("notes") },
      seats: { label: "Seats", min: 1, max: 9, onValueChange: keep("seats") },
      alerts: { onCheckedChange: keep("alerts") },
      travel: {
        label: "Travel by",
        items: items("Train", "Bus", "Boat"),
        defaultValue: "train",
        onValueChange: keep("travel"),
      },
      extras: {
        label: "Extras",
        items: items("Meals", "Bikes", "Guide"),
        defaultValue: ["meals"],
        onValueChange: keep("extras"),
      },
      meal: { label: "Meal", items: items("Fish", "Meat", "Vegan"), onValueChange: keep("meal") },
      city: { label: "City", items: items("Lagos", "Lima", "Oslo"), onValueChange: keep("city") },
      next: {
        label: "Then to",
        items: items("Lagos", "Lima", "Oslo"),
        defaultValue: "oslo",
        onValueChange: keep("next"),
      },
      languages: {
        label: "Languages",
        items: items("English", "Hindi", "Dutch"),
        multiple: true,
        defaultValue: ["english", "hindi"] as string[],
        onValueChange: keep("languages"),
      },
      booking: { label: "Booking", readOnly: true, defaultValue: "B-7" },
      pace: {
        label: "Pace",
        items: ["Slow", "Fast"],
        defaultValue: "Slow",
        onValueChange: keep("pace"),
      },
      budget: { label: "Budget", step: 5, defaultValue: 50, onValueChange: keep("budget") },
      leaves: { label: "Leaves on", onValueChange: keep("leaves") },
      papers: { label: "Papers", onValueChange: keep("papers") },
      stops: { "aria-label": "Stops", source: createSource(), columns },
      approval: {
        title: "Book the trip?",
        risk: "high",
        onApprove: () => keep("booked")(true),
        onDeny: () => keep("booked")(false),
      },
      question: {
        question: "Which hotel?",
        options: items("Harbor", "Garden"),
        onAnswer: ({ values }: QuestionAnswer) => keep("hotel")(values),
      },
      request: { title: "Who travels?", fields: requestFields, onAnswer: keep("traveler") },
      onMenuSelect: keep("menu"),
    } as const,
  };
};

export type TripProps = ReturnType<typeof createTrip>["props"];

export type Render = (props: TripProps, container: HTMLElement) => () => void;

const problemOf = (step: Promise<void>) =>
  step.then(
    () => "",
    (problem: Error) => problem.message,
  );

const spoil = async (change: (button: HTMLElement) => void) => {
  const root = document.createElement("main");
  root.innerHTML = '<button type="button">Save</button><button type="button">Send</button>';
  const person: Person = await openApp(
    (host) => {
      host.append(root);
      change(root.querySelector("button")!);
      return () => root.remove();
    },
    { patience: 100 },
  );
  return person;
};

const openForm = (fields: string, patience = 100) =>
  openApp(
    (root) => {
      root.innerHTML = `<main>${fields}</main>`;
      return () => root.replaceChildren();
    },
    { patience },
  );

export function describePerson(render: Render) {
  const open = async (hands: Hands) => {
    const { given, props } = createTrip();
    const person = await openApp((root) => render(props, root), { with: hands });
    return { given, person };
  };

  describe.for(["keyboard", "pointer"] as const)("A person with a %s", (hands) => {
    test("enters a value in every kind of field", async () => {
      const { given, person } = await open(hands);
      await person.enter({
        Name: "Ada [Okafor] {1}",
        Notes: "Two bags\nNo hurry",
        Seats: 3,
        "Tell me about delays": true,
        "Travel by": "Boat",
        Extras: ["Bikes", "Guide"],
        Meal: "Vegan",
        City: "Oslo",
        "Then to": "Lima",
        Languages: ["English", "Dutch"],
        Pace: "Fast",
        Budget: 65,
        "Leaves on": "2027-03-09",
        Papers: new File(["pass"], "pass.txt"),
      });
      await person.reads({
        Name: "Ada [Okafor] {1}",
        "Tell me about delays": "on",
        "Travel by": "Boat",
        Meal: "Vegan",
        City: "Oslo",
        "Then to": "Lima",
      });
      await person.press("Done");
      expect(given).toMatchObject({
        name: "Ada [Okafor] {1}",
        notes: "Two bags\nNo hurry",
        seats: 3,
        alerts: true,
        travel: "boat",
        meal: "vegan",
        city: "oslo",
        next: "lima",
        pace: "Fast",
        budget: 65,
        leaves: "2027-03-09",
        papers: [expect.objectContaining({ name: "pass.txt" })],
      });
      expect((given["extras"] as string[]).toSorted()).toEqual(["bikes", "guide"]);
      expect((given["languages"] as string[]).toSorted()).toEqual(["dutch", "english"]);
    });

    test.for([
      [{ Booking: "B-8" }, "is read-only"],
      [{ Seats: 30 }, 'holds "9", not "30"'],
      [{ "Tell me about delays": "on" }, "takes true or false"],
      [{ Notes: new File([], "pass.txt") }, "takes no file"],
      [{ Budget: 53 }, "stops at 55, not 53"],
    ] as const)("is told that %o does not fit", async ([fields, problem]) => {
      await open(hands);
      const hasty = createPerson({ with: hands, patience: 300 });
      expect(await problemOf(hasty.enter(fields))).toContain(problem);
    });

    test("edits cells, and is told why a cell takes no value", async () => {
      const { person } = await open(hands);
      const stops = person.in("Stops");
      await stops.editCell({ row: "S-1", column: "Place", value: "Harbor Point" });
      await stops.in("S-1").reads({ Place: "Harbor Point" });
      await stops.editCell({ row: "S-3", column: "Room", value: "Double" });
      await stops.editCell({ row: "S-120", column: "Nights", value: "4" });
      await stops.in("S-120").reads({ Nights: "4", Room: "Single" });
      const hasty = createPerson({ with: hands, patience: 500 }).in("Stops");
      await expect(hasty.editCell({ row: "S-120", column: "Stop", value: "S-0" })).rejects.toThrow(
        "cannot be edited",
      );
      await expect(
        hasty.editCell({ row: "S-120", column: "Nights", value: "many" }),
      ).rejects.toThrow('does not take "many"');
    });

    test("answers requests", async () => {
      const { given, person } = await open(hands);
      await person.in("Book the trip?").answer("Allow");
      await person.in("Which hotel?").answer("Garden");
      await person.in("Who travels?").answer({ Traveler: "Ada", "Window seat": true });
      expect(given).toMatchObject({
        booked: true,
        hotel: ["garden"],
        traveler: { name: "Ada", window: true },
      });
    });

    test("chooses from a menu", async () => {
      const { given, person } = await open(hands);
      await person.press("More");
      await person.close();
      await person.press("More");
      await person.press("Copy the trip");
      expect(given["menu"]).toBe("copy");
    });
  });

  describe("A step that a person cannot do", () => {
    test("says that the keyboard does not reach a control", async () => {
      const person = await spoil((button) => {
        button.tabIndex = -1;
      });
      expect(await problemOf(person.press("Save"))).toContain("The keyboard does not reach");
    });

    test("says what covers a control", async () => {
      const person = await spoil((button) => {
        button.insertAdjacentHTML(
          "afterend",
          '<div class="veil" style="position: fixed; inset: 0"></div>',
        );
      });
      expect(await problemOf(person.press("Save"))).toContain('<div class="veil">');
    });

    test("says that a text is only for a screen reader", async () => {
      const person = await spoil((button) => {
        button.insertAdjacentHTML(
          "afterend",
          '<p style="position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden">Saved twice</p>',
        );
      });
      expect(await problemOf(person.sees("Saved twice"))).toContain("does not show");
      await person.doesNotSee("Saved twice");
    });

    test("says which things share a name, and what is here instead", async () => {
      const person = await spoil((button) => {
        button.textContent = "Send";
      });
      expect(await problemOf(person.press("Send"))).toContain("2 things are named");
      expect(await problemOf(person.press("Save"))).toContain('- button "Send"');
      expect(page.getByRole("button").elements()).toHaveLength(2);
    });
  });

  describe("A check that does not hold", () => {
    test("fails when a field cuts a text", async () => {
      const person = await openForm('<input aria-label="Code" maxlength="3">');
      expect(await problemOf(person.enter({ Code: "abcdef" }))).toContain('holds "abc"');
      await person.enter({ Code: "xyz" });
    });

    test.for([
      { given: 3, held: "30" },
      { given: 3, held: "3,000" },
      { given: 5, held: "-5" },
      { given: 1.25, held: "1.3" },
    ])("fails when a field turns $given into $held", async ({ given, held }) => {
      const person = await openForm(`<input aria-label="Seats" onblur="this.value='${held}'">`);
      expect(await problemOf(person.enter({ Seats: given }))).toContain(`holds "${held}"`);
    });

    test.for([
      { given: 3, held: "€3.00" },
      { given: 1234.5, held: "$1,234.50" },
      { given: 1234.5, held: "1.234,50 €" },
      { given: 12000, held: "12,000" },
      { given: -5, held: "−5" },
      { given: 50, held: "50%" },
    ])("takes $held for $given", async ({ given, held }) => {
      const person = await openForm(`<input aria-label="Seats" onblur="this.value='${held}'">`);
      await person.enter({ Seats: given });
    });

    test("fails for a control that is off, and for one that is on", async () => {
      const person = await openForm("<button disabled>Save</button><button>Send</button>");
      expect(await problemOf(person.press("Save"))).toContain("is turned off");
      expect(await problemOf(person.cannotPress("Send"))).toContain("can be pressed");
      await person.cannotPress("Save");
    });

    test("fails for a wrong value and a wrong focus", async () => {
      const person = await openForm('<input aria-label="City" value="Oslo"><button>Send</button>');
      expect(await problemOf(person.reads({ City: "Lima" }))).toContain('City is "Oslo"');
      await person.press("Send");
      expect(await problemOf(person.isOn("City"))).toContain('The focus is on button "Send"');
    });

    test.for([
      { between: [], when: "at once" },
      { between: ["The bus leaves at noon"], when: "after another sentence" },
    ])("fails for a sentence that is said twice, $when", async ({ between }) => {
      const person = await openForm("<p>Saved</p>", 2000);
      for (const text of ["Trip saved", ...between, "Trip saved"]) sharedAnnouncer().say(text);
      expect(await problemOf(person.hears("Trip saved"))).toContain("It was said 2 times");
    });

    test("fails for a sentence that should not be said", async () => {
      const person = await openForm("<p>Saved</p>");
      sharedAnnouncer().say("Trip found");
      await expect
        .poll(() => problemOf(person.hasNotHeard("Trip found")), { timeout: 5000 })
        .toContain("It was said");
    });

    test("fails for a page that is too wide", async () => {
      await openForm('<h1>Trip</h1><div style="inline-size: 25rem">Oslo</div>');
      expect(await screenProblems()).toEqual([
        "320 light: culmen scrolls sideways",
        "320 dark: culmen scrolls sideways",
      ]);
    });
  });
}
