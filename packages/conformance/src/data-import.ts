import { sharedAnnouncer } from "@culmen/core";
import { createOperator, type Operator } from "@culmen/core/engines/bridge";
import type { ImportSessionOptions } from "@culmen/core/engines/import";
import { createJobList } from "@culmen/core/engines/jobs";
import spec from "@culmen/core/specs/data-import";
import { afterEach, describe, expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { pressNextChoice } from "./next-choice.ts";
import { expectNoAxeViolations } from "./overlay.ts";
import {
  customerFields,
  importSamples,
  mixedCustomers,
  sampleFile,
  unmatchedCustomers,
  walkImport,
  type ImportSample,
} from "./samples/import.ts";
import {
  customerSheets,
  spreadsheetFile,
  unsureCustomers,
  type SpreadsheetSample,
} from "./samples/spreadsheet.ts";
import { describeStatic, type StaticContract } from "./static.ts";

type Options = ImportSessionOptions<typeof customerFields>;

export type DataImportContract = Omit<StaticContract<typeof spec>, "children"> &
  Partial<Omit<Options, "locale" | "t" | "disabled">> & {
    operator?: Operator;
    actionNoun?: string;
  };

export type Render = (props: DataImportContract, container: HTMLElement) => () => void;

const root = () => document.querySelector<HTMLElement>(".culmen-data-import")!;

const part = (name: string) => document.querySelector<HTMLElement>(`.culmen-data-import__${name}`)!;

const parts = (name: string) => [
  ...document.querySelectorAll<HTMLElement>(`.culmen-data-import__${name}`),
];

const step = () => root().dataset.step;

const titleOf = () => part("step-title");

const press = (name: string | RegExp) => userEvent.click(page.getByRole("button", { name }));

const columnSelect = (name: string) => page.getByRole("combobox", { name, exact: true });

const cell = (text: string) =>
  [...document.querySelectorAll<HTMLElement>('.culmen-data-grid [role="gridcell"]')].find(
    ({ textContent }) => textContent === text,
  );

const counts = () => parts("count").map(({ textContent }) => textContent);

const settled = () => new Promise<void>((resolve) => setTimeout(resolve, 30));

const heard = (what: RegExp) =>
  sharedAnnouncer()
    .history()
    .map(({ text }) => text)
    .filter((text) => what.test(text));

const replacing = (value: string) => {
  const select = page.getByRole("combobox", { name: `Replace ${value} with` });
  const button = () => select.element().closest("li")!.querySelector("button")!;
  return { select, button };
};

const csv = (rows: number) =>
  ["Name,Email", ...Array.from({ length: rows }, (_, at) => `Row ${at},row${at}@example.com`)].join(
    "\n",
  );

const isHeld = () => !dispatchEvent(new Event("beforeunload", { cancelable: true }));

const ends = () => heard(/twelve\.csv is done|12 rows imported/);

const holding = () => {
  const calls: {
    names: readonly string[];
    first: number;
    signal: AbortSignal;
    done: (answer?: Awaited<ReturnType<Options["onImport"]>>) => void;
    fail: () => void;
  }[] = [];
  const onImport: Options["onImport"] = (rows, { first, signal }) =>
    new Promise((resolve, reject) => {
      signal.addEventListener("abort", () => reject(signal.reason));
      calls.push({
        names: rows.map(({ name }) => name),
        first,
        signal,
        done: (answer) => resolve(answer),
        fail: () => reject(new Error("offline")),
      });
    });
  return { calls, onImport };
};

const quietly = () => {
  const report = vi.spyOn(globalThis, "reportError").mockImplementation(() => undefined);
  onTestFinished(() => report.mockRestore());
  return report;
};

export function describeDataImport(render: Render, isLive = false) {
  describeStatic(spec, render);

  if (!isLive) return;

  const disposers: (() => void)[] = [];

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
  });

  const show = (props: DataImportContract = {}) => {
    document.body.classList.add("culmen");
    const host = document.body.appendChild(document.createElement("main"));
    const dispose = render(props, host);
    disposers.push(dispose);
    return dispose;
  };

  const open = async (
    { name, content }: Pick<ImportSample, "name" | "content">,
    presses: readonly ("next" | "start")[] = [],
    props: DataImportContract = {},
  ) => {
    const dispose = show(props);
    await walkImport(root(), sampleFile({ name, content }), presses);
    return dispose;
  };

  const openSpreadsheet = async (sample: SpreadsheetSample, props: DataImportContract = {}) => {
    show(props);
    await walkImport(root(), spreadsheetFile(sample));
  };

  describe("DataImport with a file", () => {
    test.each(Object.entries(importSamples))(
      "%s ends on its step and counts",
      async (_, sample: ImportSample) => {
        await open(sample);
        await expect
          .poll(() => step() === "match" || part("missing") !== null, { timeout: 5000 })
          .toBe(true);
        if (step() === "match") await press("Continue");
        await expect.poll(step).toBe(sample.step);
        if (sample.step === "file") {
          expect(part("missing").textContent).not.toBe("");
          return;
        }
        if (sample.step === "match") {
          await expect.poll(() => document.activeElement).toBe(part("missing"));
          return;
        }
        const wanted = [
          expect.stringMatching(new RegExp(`^${sample.rows - sample.wrong} rows? (is|are) ready$`)),
          ...(sample.wrong > 0
            ? [expect.stringMatching(new RegExp(`^${sample.wrong} rows? ha(s|ve) a problem$`))]
            : []),
        ];
        await expect.poll(counts, { timeout: 5000 }).toEqual(wanted);
        const formulas = parts("summary").map(({ textContent }) => parseInt(textContent!, 10));
        expect(formulas).toEqual(sample.formulas > 0 ? [sample.formulas] : []);
      },
    );

    test("moves focus to the title of each step, but not when it first shows", async () => {
      show();
      await settled();
      expect(document.activeElement).toBe(document.body);
      await walkImport(root(), sampleFile(importSamples.clean));
      await expect.poll(step).toBe("match");
      await expect.poll(() => document.activeElement).toBe(titleOf());
      await press("Continue");
      await expect.poll(() => document.activeElement?.textContent).toBe("Fix problems");
      await press("Import 2 rows");
      await expect.poll(() => document.activeElement?.textContent).toBe("Import");
      await press("Import another file");
      await expect.poll(() => document.activeElement?.textContent).toBe("Choose a file");
    });

    test("every step passes axe", async () => {
      await open(mixedCustomers);
      await expect.poll(step).toBe("match");
      await expectNoAxeViolations();
      await press("Continue");
      await expect.poll(() => parts("wrong").length).toBeGreaterThan(0);
      await expectNoAxeViolations();
      await press("Skip 4 rows");
      await press("Import 2 rows");
      await expect.element(page.getByText("2 rows imported")).toBeVisible();
      await expectNoAxeViolations();
    });

    test("names a select by the header and describes it by samples and how it matched", async () => {
      await open(importSamples.german);
      const select = columnSelect("Firma");
      await expect.element(select).toHaveValue("name");
      await expect
        .element(select)
        .toHaveAccessibleDescription(
          /For example Bäckerei Groß, Müller GmbH\s*Matched by another name/,
        );
      await expect
        .element(page.getByRole("combobox", { name: "Text encoding" }))
        .toHaveValue("windows-1252");
      await expect.element(page.getByText(/The encoding is a guess/)).toBeVisible();
    });

    test("a field that is chosen again moves to the new column", async () => {
      await open({
        name: "mails.csv",
        content: "Name,Email,Second\nAda,a@example.com,b@x.example",
      });
      await expect.element(columnSelect("Email")).toHaveValue("email");
      await columnSelect("Second").selectOptions("Email");
      await expect.element(columnSelect("Second")).toHaveValue("email");
      await expect.element(columnSelect("Email")).toHaveValue("$leave-out");
      await expect.element(columnSelect("Second")).toHaveAccessibleDescription(/Matched by you/);
    });

    test("a required field without a column holds Continue, says so and takes focus", async () => {
      await open(unmatchedCustomers, ["next"]);
      await expect.poll(() => document.activeElement).toBe(part("missing"));
      expect(part("missing").textContent).toBe("Match a column to Email before you go on.");
      expect(step()).toBe("match");
      await columnSelect("Contact person").selectOptions("Email");
      await expect.poll(() => part("missing")).toBeNull();
    });

    test("a file chosen after Back keeps what the person matched, by header", async () => {
      await open(unmatchedCustomers);
      await columnSelect("Contact person").selectOptions("Email");
      await press("Back");
      await expect.element(page.getByText("contacts.csv")).toBeVisible();
      await walkImport(
        root(),
        sampleFile({ name: "more.csv", content: "City,Contact person\nLagos,ada@okafor.example" }),
      );
      await expect.element(columnSelect("Contact person")).toHaveValue("email");
    });

    test("asks which comes first, day or month, and the answer clears the problem", async () => {
      await open(importSamples.unclear, ["next"]);
      const order = page.getByRole("combobox", { name: "Customer since: Dates are written as" });
      await expect.element(order).toBeVisible();
      await order.selectOptions("Day, month, year");
      const decimals = page.getByRole("combobox", { name: /^Yearly spend: Decimals/ });
      await decimals.selectOptions("A point, like 1,234.50");
      await expect.poll(counts).toEqual(["2 rows are ready", "1 row has a problem"]);
      await expect.element(page.getByText(/Yearly spend: Enter a number/).first()).toBeVisible();
    });

    test("a spreadsheet file and a file over the limit each say what to do", async () => {
      show({ limits: { maxFileSize: 1_000_000 } });
      await walkImport(root(), new File([new Uint8Array(1_500_001)], "big.csv"));
      await expect
        .poll(() => part("missing")?.textContent)
        .toBe("This file has 1.6 MB. The most is 1 MB.");
      await walkImport(
        root(),
        new File([new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0, 0])], "customers.csv"),
      );
      await expect
        .poll(() => part("missing")?.textContent)
        .toBe(
          "This kind of spreadsheet file cannot be read. Save it as .xlsx or CSV, then choose the new file.",
        );
      await walkImport(
        root(),
        new File([new Uint8Array([0x50, 0x4b, 3, 4, 0, 0])], "customers.csv"),
      );
      await expect
        .poll(() => part("missing")?.textContent)
        .toBe(
          "This spreadsheet file is damaged. Open it in a spreadsheet app, save it as .xlsx or CSV, then choose the new file.",
        );
    });

    test("reads the first sheet of a .xlsx file, says what is hidden, and takes another sheet", async () => {
      const onImport = vi.fn<Options["onImport"]>();
      await openSpreadsheet(customerSheets, { onImport });
      const sheet = page.getByRole("combobox", { name: "Sheet", exact: true });
      await expect.element(sheet).toHaveValue("0");
      expect(part("line").textContent).toBe(
        "1 row that is hidden in the spreadsheet was read too. 1 hidden sheet was left out.",
      );
      await expect
        .element(page.getByRole("combobox", { name: "Columns are separated by" }))
        .not.toBeInTheDocument();
      await expectNoAxeViolations();
      await sheet.selectOptions("Last year");
      await expect.poll(() => part("summary")?.textContent).toMatch(/^1 row read, 6 of 6/);
      await expect.element(sheet).toHaveValue("1");
      await expect.poll(() => root().contains(document.activeElement)).toBe(true);
      await press("Continue");
      await press("Import 1 row");
      await expect.poll(() => onImport.mock.calls.length).toBe(1);
      expect(onImport.mock.lastCall![0]).toEqual([
        {
          number: "00009",
          name: "Haddad & Sons",
          email: "omar@haddad.example",
          country: "de",
          spend: 800,
          joined: "2023-03-10",
        },
      ]);
    });

    test("another sheet can be chosen when the first one has no rows", async () => {
      const [first, second] = customerSheets.sheets;
      await openSpreadsheet({ ...customerSheets, sheets: [{ ...first!, rows: "" }, second!] });
      await expect.poll(() => part("missing")?.textContent).toBe("This file has no rows.");
      await page.getByRole("combobox", { name: "Sheet", exact: true }).selectOptions("Last year");
      await expect.poll(step).toBe("match");
    });

    test("a cell without a value that can be trusted is a problem to fix", async () => {
      await openSpreadsheet(unsureCustomers);
      await expect.poll(step).toBe("match");
      await press("Continue");
      await expect.poll(counts).toEqual(["1 row is ready", "2 rows have a problem"]);
      await expect
        .poll(() => parts("problem").map(({ textContent }) => textContent))
        .toEqual([
          expect.stringContaining("Customer number: A spreadsheet keeps only 15 digits"),
          expect.stringContaining("Yearly spend: The spreadsheet shows an error here."),
          expect.stringContaining("Yearly spend: The file holds no result for this formula."),
          expect.stringContaining("Customer since: The spreadsheet holds no real date here."),
        ]);
      await press("Keep 1 number in Customer number");
      await expect.poll(() => parts("problem").length).toBe(3);
      expect(part("keep")).toBeNull();
      await expect.poll(() => cell("1234567890123450")?.querySelector("mark")).toBeNull();
      await expect.poll(() => root().contains(document.activeElement)).toBe(true);
    });

    test("a quotation mark in the wrong place offers another separator", async () => {
      await open({ name: "odd.csv", content: 'Name;Email\n"Ada, "B";ada@example.com\n' });
      await expect.poll(() => part("missing")).not.toBeNull();
      await expect
        .element(page.getByRole("combobox", { name: "Columns are separated by" }))
        .toBeVisible();
    });

    test("reading can be canceled, and focus is not lost", async () => {
      show();
      const slow = new File([csv(10)], "slow.csv");
      let isCanceled = false;
      Object.defineProperty(slow, "stream", {
        value: () =>
          new ReadableStream({
            cancel: () => {
              isCanceled = true;
            },
          }),
      });
      Object.defineProperty(slow, "slice", { value: () => slow });
      await walkImport(root(), slow);
      await expect.element(page.getByText("Reading slow.csv")).toBeVisible();
      await press("Cancel");
      await expect.element(page.getByRole("button", { name: /Browse for a file/ })).toBeVisible();
      expect(isCanceled).toBe(true);
      await expect.poll(() => document.activeElement).toBe(titleOf());
    });

    test("a given table starts at the columns and leaves the first step out", async () => {
      show({ table: { header: ["Name", "Email"], rows: [["Ada", "ada@example.com"]] } });
      expect(step()).toBe("match");
      expect(
        [...root().querySelectorAll(".culmen-stepper__label")].map(
          ({ textContent }) => textContent,
        ),
      ).toEqual(["Match columns", "Fix problems", "Import"]);
      await expect.poll(() => page.getByRole("button", { name: "Back" }).elements()).toEqual([]);
      await expect
        .element(page.getByRole("combobox", { name: "Columns are separated by" }))
        .not.toBeInTheDocument();
    });
  });

  describe("DataImport reads a file again", () => {
    test.each([
      ["Sheet", () => openSpreadsheet(customerSheets)],
      ["Columns are separated by", () => open(importSamples.unclear)],
    ])("the focus comes back to %s, so an arrow key can go on", async (name, openFile) => {
      await openFile();
      const list = page.getByRole("combobox", { name, exact: true });
      await expect.element(list).toBeVisible();
      const first = list.element() as HTMLSelectElement;
      const before = first.selectedIndex;
      await pressNextChoice(first);
      await expect.poll(() => first.isConnected).toBe(false);
      await expect.element(list).toBeVisible();
      await expect.poll(() => document.activeElement).toBe(list.element());
      expect((list.element() as HTMLSelectElement).selectedIndex).toBe(before + 1);
    });
  });

  describe("DataImport fixes rows", () => {
    test("replaces every cell with the same wrong choice when Replace all is pressed", async () => {
      await open(mixedCustomers, ["next"]);
      const { select, button } = replacing("Bharat");
      await expect.element(select).toBeVisible();
      expect(button().disabled).toBe(true);
      await pressNextChoice(select.element() as HTMLSelectElement);
      await pressNextChoice(select.element() as HTMLSelectElement);
      expect(document.activeElement).toBe(select.element());
      await select.selectOptions("India");
      expect(counts()).toEqual(["2 rows are ready", "4 rows have a problem"]);
      await userEvent.keyboard("{Tab}");
      expect(document.activeElement).toBe(button());
      await userEvent.keyboard("{Enter}");
      await expect
        .element(page.getByRole("combobox", { name: "Replace Bharat with" }))
        .not.toBeInTheDocument();
      await expect.poll(counts).toEqual(["3 rows are ready", "3 rows have a problem"]);
    });

    test("replaces a repeated text with one typed value", async () => {
      await open(
        {
          name: "dates.csv",
          content: "Name,Email,Customer since\nA,a@x.example,none\nB,b@x.example,none",
        },
        ["next"],
      );
      const field = page.getByRole("textbox", { name: "Replace none with" });
      await field.fill("2026-01-31");
      await userEvent.keyboard("{Enter}");
      await expect.poll(counts).toEqual(["2 rows are ready"]);
      await expect.poll(() => document.activeElement).toBe(titleOf());
    });

    test("edits a cell in the rows, and the row stays in place without its problem", async () => {
      await open(mixedCustomers, ["next"]);
      await expect.poll(() => cell("omar.haddad.example")).toBeDefined();
      await userEvent.dblClick(cell("omar.haddad.example")!);
      await userEvent.keyboard("{Control>}a{/Control}omar@haddad.example{Enter}");
      await expect.poll(() => cell("omar.haddad.example")).toBeUndefined();
      await replacing("Bharat").select.selectOptions("India");
      replacing("Bharat").button().click();
      await expect.poll(counts).toEqual(["4 rows are ready", "2 rows have a problem"]);
      await expect.poll(() => cell("omar@haddad.example")).toBeDefined();
      expect(cell("omar@haddad.example")!.querySelector("mark")).toBeNull();
      const isOnly = page.getByRole("checkbox", { name: "Only rows with a problem" });
      await userEvent.click(isOnly);
      await expect.poll(() => cell("Okafor Foods")).toBeDefined();
      await userEvent.click(isOnly);
      await expect.poll(() => cell("Haddad & Sons")).toBeUndefined();
    });

    test("import waits until each wrong row is fixed or skipped", async () => {
      const onImport = vi.fn<Options["onImport"]>();
      await open(mixedCustomers, ["next"], { onImport });
      await expect.poll(counts).toEqual(["2 rows are ready", "4 rows have a problem"]);
      await press("Import 2 rows");
      await expect.poll(() => document.activeElement).toBe(part("missing"));
      expect(part("missing").textContent).toBe(
        "Fix or skip every row with a problem before you import.",
      );
      expect(onImport).not.toHaveBeenCalled();
      await press("Skip 4 rows");
      await expect.poll(counts).toEqual(["2 rows are ready", "4 rows skipped"]);
      await expect.poll(() => root().contains(document.activeElement)).toBe(true);
      await press("Import 2 rows");
      await expect.element(page.getByText("2 rows imported")).toBeVisible();
      expect(onImport.mock.lastCall![0]).toEqual([
        expect.objectContaining({ number: "0012", spend: 1200.5, country: "ng" }),
        expect.objectContaining({ number: "0017", name: "Bäckerei Groß" }),
      ]);
    });

    test("shows what the server found, and checks again after it did not answer", async () => {
      quietly();
      let isOffline = true;
      const check: Options["check"] = (rows) => {
        if (isOffline) throw new Error("offline");
        return rows.flatMap(({ name }, row) =>
          name === "Lin Studio" ? [{ row, field: "email", message: "This address is taken." }] : [],
        );
      };
      await open(importSamples.clean, ["next"], { check });
      await expect
        .poll(() => part("missing")?.textContent)
        .toContain("The rows could not be checked.");
      isOffline = false;
      await press("Try again");
      await expect.element(page.getByText("Email: This address is taken.").first()).toBeVisible();
      expect(part("missing")).toBeNull();
    });

    test("a word without spaces stays inside a narrow screen", async () => {
      const long = "x".repeat(200);
      await open(
        {
          name: `${long}.csv`,
          content: `${long},Name,Email,Country\n${long},${long},${long},${long}`,
        },
        [],
      );
      root().style.inlineSize = "18rem";
      await expect.poll(step).toBe("match");
      expect(root().scrollWidth).toBe(root().clientWidth);
      await press("Continue");
      await expect.poll(() => parts("problem").length).toBeGreaterThan(0);
      expect(root().scrollWidth).toBe(root().clientWidth);
    });
  });

  describe("DataImport sends rows", () => {
    const twelve = { name: "twelve.csv", content: csv(12) };

    test("sends batches in order and cancels between two, and says what was not sent", async () => {
      const { calls, onImport } = holding();
      const onDone = vi.fn();
      await open(twelve, ["next", "start"], { onImport, onDone, batch: 5 });
      await expect.poll(() => calls.length).toBe(1);
      calls[0]!.done();
      await expect.poll(() => calls.length).toBe(2);
      expect(calls.map(({ first }) => first)).toEqual([0, 5]);
      await expect
        .element(page.getByRole("progressbar"))
        .toHaveAttribute("aria-valuetext", "5 of 12 rows imported");
      await press("Cancel");
      expect(calls[1]!.signal.aborted).toBe(true);
      await expect.element(page.getByText("Import canceled")).toBeVisible();
      await expect.element(page.getByText("5 rows imported")).toBeVisible();
      await expect.element(page.getByText("2 rows not sent")).toBeVisible();
      await expect
        .element(page.getByText("The app did not confirm 5 rows. They may have been imported."))
        .toBeVisible();
      expect(onDone).toHaveBeenCalledOnce();
      expect(onDone.mock.lastCall![0]).toMatchObject({ sent: 5, unsent: 2, unconfirmed: 5 });
      await expect
        .poll(() => heard(/canceled/), { timeout: 12_000 })
        .toEqual([expect.stringMatching(/^Import canceled\. 5 rows imported\./)]);
      await expect.poll(() => root().contains(document.activeElement)).toBe(true);
    });

    test("says that rows may have arrived when a batch failed, and Try again sends only that batch", async () => {
      quietly();
      const { calls, onImport } = holding();
      await open(twelve, ["next", "start"], { onImport, batch: 5 });
      await expect.poll(() => calls.length).toBe(1);
      calls[0]!.done();
      await expect.poll(() => calls.length).toBe(2);
      calls[1]!.fail();
      await expect.element(page.getByText("5 of 12 rows imported")).toBeVisible();
      const warning = "The app did not confirm 5 rows. They may have been imported.";
      await expect.element(page.getByText(warning)).toBeVisible();
      await expect
        .poll(
          () =>
            sharedAnnouncer()
              .history()
              .filter(({ text }) => text.includes("stopped")),
          {
            timeout: 12_000,
          },
        )
        .toEqual([
          expect.objectContaining({ text: expect.stringContaining(warning), priority: "now" }),
        ]);
      await press("Try again");
      await expect.poll(() => calls.length).toBe(3);
      expect(calls[2]!.names).toEqual(calls[1]!.names);
      calls[2]!.done();
      await expect.poll(() => calls.length).toBe(4);
      calls[3]!.done({ refused: [{ row: 1, message: "Known." }], updated: 1 });
      await expect.element(page.getByText("11 rows imported")).toBeVisible();
      expect(part("refused").textContent).toBe("Row 13: Known.");
      await expect.element(page.getByText("1 row updated")).toBeVisible();
    });

    test("a row that is refused for two reasons counts once, and shows both", async () => {
      const refused = [
        { row: 1, message: "Known." },
        { row: 1, message: "Blocked." },
      ];
      await open(twelve, ["next", "start"], { onImport: () => ({ refused }) });
      await expect.element(page.getByText("11 rows imported")).toBeVisible();
      await expect.element(page.getByText("1 row refused")).toBeVisible();
      expect([...part("refused").children].map(({ textContent }) => textContent)).toEqual([
        "Row 3: Known.",
        "Row 3: Blocked.",
      ]);
    });

    test("a long list of refused rows takes focus, so the keyboard can scroll it", async () => {
      const refused = Array.from({ length: 40 }, (_, row) => ({ row, message: "Known." }));
      await open({ name: "many.csv", content: csv(40) }, ["next", "start"], {
        onImport: () => ({ refused }),
      });
      const list = page.getByRole("list", { name: "40 rows refused" });
      await expect.element(list).toBeVisible();
      expect(part("refused").scrollHeight).toBeGreaterThan(part("refused").clientHeight);
      await expectNoAxeViolations();
      await userEvent.tab();
      expect(document.activeElement).toBe(part("refused"));
      await userEvent.keyboard("{End}");
      await expect.poll(() => part("refused").scrollTop).toBeGreaterThan(0);
    });

    test("the rows are locked once they are sent, until another file is chosen", async () => {
      const { calls, onImport } = holding();
      await open(twelve, ["next", "start"], { onImport });
      await expect.poll(() => calls.length).toBe(1);
      expect(document.querySelector(".culmen-data-grid")).toBeNull();
      expect(
        [...root().querySelectorAll("button.culmen-stepper__label")].filter(
          (button) => button.getAttribute("aria-disabled") !== "true",
        ),
      ).toEqual([]);
      calls[0]!.done();
      await press("Import another file");
      await expect.element(page.getByRole("button", { name: /Browse for a file/ })).toBeVisible();
    });

    test("holds the page only while it sends, and stops when it goes away", async () => {
      const { calls, onImport } = holding();
      const onDone = vi.fn();
      const dispose = await open(twelve, ["next"], { onImport, onDone });
      await expect.poll(counts).toEqual(["12 rows are ready"]);
      expect(isHeld()).toBe(false);
      await press("Import 12 rows");
      await expect.poll(isHeld).toBe(true);
      dispose();
      await expect.poll(() => calls[0]!.signal.aborted).toBe(true);
      await settled();
      expect(isHeld()).toBe(false);
      expect(onDone).not.toHaveBeenCalled();
    });

    test("goes on in a job list after it goes away, and its end is said once", async () => {
      const { calls, onImport } = holding();
      const list = createJobList();
      const dispose = await open(twelve, ["next", "start"], { onImport, list, batch: 6 });
      await expect.poll(() => calls.length).toBe(1);
      await expect.element(page.getByText(/You can leave this page/)).toBeVisible();
      expect(list.read()).toMatchObject([
        { title: "Import twelve.csv", status: "running", total: 12 },
      ]);
      dispose();
      calls[0]!.done();
      await expect.poll(() => calls.length).toBe(2);
      expect(calls[1]!.signal.aborted).toBe(false);
      calls[1]!.done();
      await expect.poll(() => list.read()[0]?.status).toBe("done");
      const next = holding();
      await open(twelve, ["next", "start"], { onImport: next.onImport, list });
      await expect.poll(() => next.calls.length).toBe(1);
      next.calls[0]!.done();
      await expect.element(page.getByText("12 rows imported")).toBeVisible();
      await expect.poll(ends, { timeout: 12_000 }).toHaveLength(1);
      await settled();
      expect(ends()).toHaveLength(1);
    }, 20_000);

    test("says the rows read, the problems and the result, each once", async () => {
      await open(mixedCustomers, ["next"]);
      await expect
        .poll(() => heard(/^4 rows have a problem\. 2 rows are ready\.$/), { timeout: 12_000 })
        .toHaveLength(1);
      await press("Skip 4 rows");
      await press("Import 2 rows");
      await expect
        .poll(() => heard(/^2 rows imported\. 4 rows skipped\.$/), { timeout: 12_000 })
        .toHaveLength(1);
      await settled();
      expect(heard(/2 rows imported/)).toHaveLength(1);
    });
  });

  describe("DataImport with an agent", () => {
    test("an agent sees no control of the import, and cannot press or set one", async () => {
      const onImport = vi.fn<Options["onImport"]>();
      const operator = createOperator({ allow: () => true });
      onTestFinished(operator.destroy);
      await open(mixedCustomers, [], { onImport, operator });
      const agent = operator.agent({ id: "helper", name: "Helper" });
      const run = (name: string, input: Record<string, unknown>) =>
        agent
          .tools()
          .find((one) => one.name === name)!
          .run(input);
      const offered = ["readImport", "matchColumns", "fixCells", "skipRows", "startImport"];
      await expect
        .poll(() => agent.tools().map(({ name }) => name))
        .toEqual(expect.arrayContaining(offered));
      await expect.poll(() => root().hasAttribute("data-agent-hidden")).toBe(true);
      expect(agent.snapshot()).toEqual([]);
      expect(
        await run("setControls", { controls: [{ control: "Email", value: "$leave-out" }] }),
      ).toMatchObject({ ok: false });
      await expect.element(columnSelect("Email")).toHaveValue("email");
      await press("Continue");
      await expect.poll(() => cell("Novak Press")).toBeDefined();
      expect(agent.snapshot()).toEqual([]);
      expect(JSON.stringify(await run("readScreen", {}))).not.toContain("Novak");
      expect(await run("press", { control: "Skip 4 rows" })).toMatchObject({ ok: false });
      expect(await run("pressConsequential", { control: "Skip 4 rows" })).toMatchObject({
        ok: false,
      });
      expect(counts()).toEqual(["2 rows are ready", "4 rows have a problem"]);
      await press("Skip 4 rows");
      await expect.poll(counts).toEqual(["2 rows are ready", "4 rows skipped"]);
      expect(await run("press", { control: "Import 2 rows" })).toMatchObject({ ok: false });
      expect(await run("pressConsequential", { control: "Import 2 rows" })).toMatchObject({
        ok: false,
      });
      await settled();
      expect(step()).toBe("fix");
      expect(onImport).not.toHaveBeenCalled();
    });

    test("shows what the agent matched, holds its start while a change is open, and undoes it", async () => {
      const onImport = vi.fn<Options["onImport"]>();
      const operator = createOperator({ allow: () => true });
      onTestFinished(operator.destroy);
      await open(unmatchedCustomers, [], { onImport, operator, actionNoun: "Customers" });
      const agent = operator.agent({ id: "helper", name: "Helper" });
      const tool = (name: string) => agent.tools().find((one) => one.name === name)!;
      await expect.poll(() => tool("matchCustomersColumns")).toBeDefined();
      await tool("matchCustomersColumns").run({ matches: [{ column: 2, field: "email" }] });
      await expect.element(columnSelect("Contact person")).toHaveValue("email");
      await expect
        .element(columnSelect("Contact person"))
        .toHaveAccessibleDescription(/Matched by an agent/);
      expect(await tool("startCustomers").run({})).toMatchObject({ ok: false });
      expect(onImport).not.toHaveBeenCalled();
      const [change] = operator.changes.changes();
      await operator.changes.undo([change!.id]);
      await expect.element(columnSelect("Contact person")).toHaveValue("$leave-out");
    });
  });
}
