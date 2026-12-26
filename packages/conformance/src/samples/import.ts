import { defineFields } from "@culmen/core/engines/form";
import type { Operator } from "@culmen/core/engines/bridge";
import type { ImportStep } from "@culmen/core/engines/import";

export const customerFields = defineFields([
  { name: "number", label: "Customer number", type: "text", aliases: ["ID", "Kundennummer"] },
  { name: "name", label: "Name", type: "text", required: true, aliases: ["Company", "Firma"] },
  { name: "email", label: "Email", type: "email", required: true, unique: true },
  { name: "phone", label: "Phone", type: "text", aliases: ["Telefon"] },
  {
    name: "country",
    label: "Country",
    type: "choice",
    aliases: ["Land"],
    options: [
      { value: "de", label: "Germany" },
      { value: "in", label: "India" },
      { value: "ng", label: "Nigeria" },
    ],
  },
  { name: "spend", label: "Yearly spend", type: "number", aliases: ["Umsatz"] },
  { name: "joined", label: "Customer since", type: "date", aliases: ["Joined", "Kunde seit"] },
]);

export interface ImportSample {
  readonly name: string;
  readonly content: string | Uint8Array<ArrayBuffer>;
  readonly step: ImportStep;
  readonly rows: number;
  readonly wrong: number;
  readonly formulas: number;
}

const inWindows1252 = (text: string) =>
  Uint8Array.from(text, (character) => character.charCodeAt(0));

const inUtf16 = (text: string) =>
  Uint8Array.from(
    [0xfeff, ...Array.from(text, (character) => character.charCodeAt(0))].flatMap((unit) => [
      unit & 0xff,
      unit >> 8,
    ]),
  );

const header = "Customer number,Name,Email,Phone,Country,Yearly spend,Customer since";

export const importSamples = {
  clean: {
    name: "customers.csv",
    content: `${header}\n0012,Okafor Foods,ada@okafor.example,020 555 0134,Nigeria,"1,200.50",2024-03-09\n0013,Lin Studio,grace@lin.example,,India,900,2025-11-30\n`,
    step: "fix",
    rows: 2,
    wrong: 0,
    formulas: 0,
  },
  german: {
    name: "kunden.csv",
    content: inWindows1252(
      "sep=;\r\nKundennummer;Firma;Email;Telefon;Land;Umsatz;Kunde seit\r\n0044;Bäckerei Groß;info@gross.example;030 5550;Germany;1.234,50;13.01.2026\r\n0045;Müller GmbH;post@mueller.example;;Germany;1.200;02.03.2025\r\n",
    ),
    step: "fix",
    rows: 2,
    wrong: 0,
    formulas: 0,
  },
  utf16: {
    name: "customers.txt",
    content: inUtf16(
      "ID\tName\tEmail\r\n7\tŁódź Press\tpress@lodz.example\r\n8\tदिल्ली Books\tbooks@delhi.example\r\n",
    ),
    step: "fix",
    rows: 2,
    wrong: 0,
    formulas: 0,
  },
  quoted: {
    name: "quoted.csv",
    content:
      'Name,Email,Phone\n"Haddad, Sons\nand ""Friends""",omar@haddad.example,"020\r\n555"\n"5"" Pipes",pipes@example.com,\n',
    step: "fix",
    rows: 2,
    wrong: 0,
    formulas: 0,
  },
  ragged: {
    name: "ragged.csv",
    content:
      "Name,Email,Phone\nShort,short@example.com\n\nAcme, Inc,acme@example.com,020 555\nEnds,ends@example.com,020 556,,\n,,\n",
    step: "fix",
    rows: 3,
    wrong: 1,
    formulas: 0,
  },
  headers: {
    name: "headers.csv",
    content: "Name,Email,Email,,Note\nAda,ada@example.com,old@example.com,x,first\n",
    step: "fix",
    rows: 1,
    wrong: 0,
    formulas: 0,
  },
  unclear: {
    name: "unclear.csv",
    content:
      'Name,Email,Customer since,Yearly spend\nAda,ada@example.com,01/02/2026,"1,234"\nGrace,grace@example.com,03/04/2026,12\nOmar,omar@example.com,05/05/2026,7.5e3\n',
    step: "fix",
    rows: 3,
    wrong: 3,
    formulas: 0,
  },
  noHeader: {
    name: "no-header.csv",
    content: "0012,Okafor Foods,ada@okafor.example\n0013,Lin Studio,grace@lin.example\n",
    step: "match",
    rows: 2,
    wrong: 0,
    formulas: 0,
  },
  missing: {
    name: "missing.csv",
    content: "Name,Contact person\nOkafor Foods,Ada\nLin Studio,Grace\n",
    step: "match",
    rows: 2,
    wrong: 0,
    formulas: 0,
  },
  formulas: {
    name: "formulas.csv",
    content:
      'Name,Email,Phone,Yearly spend\n"=HYPERLINK(""https://evil.example"",""Click"")",a@example.com,+1-555-0134,-5\n\'=1+1,b@example.com,\'+49 30 5550,(500)\nPlain,b@example.com,020,$7\n',
    step: "fix",
    rows: 3,
    wrong: 1,
    formulas: 4,
  },
  headerOnly: {
    name: "empty.csv",
    content: `${header}\r\n`,
    step: "file",
    rows: 0,
    wrong: 0,
    formulas: 0,
  },
  openQuote: {
    name: "open-quote.csv",
    content: 'Name,Email\nAda,ada@example.com\n"Grace,grace@example.com\nOmar,omar@example.com\n',
    step: "file",
    rows: 0,
    wrong: 0,
    formulas: 0,
  },
} as const satisfies Record<string, ImportSample>;

export const sampleFile = ({ name, content }: Pick<ImportSample, "name" | "content">): File =>
  new File([content], name);

const waitFor = async <T>(find: () => T | null | undefined, isWanted: () => boolean) => {
  for (;;) {
    const found = find();
    if (found || !isWanted()) return found;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

export const walkImport = async (
  root: HTMLElement,
  file: File,
  presses: readonly ("next" | "start")[] = [],
): Promise<void> => {
  const isThere = () => root.isConnected;
  const input = await waitFor(
    () => root.querySelector<HTMLInputElement>('input[type="file"]'),
    isThere,
  );
  if (!input) return;
  const held = new DataTransfer();
  held.items.add(file);
  input.files = held.files;
  input.dispatchEvent(new Event("change", { bubbles: true }));
  for (const name of presses)
    (
      await waitFor(
        () =>
          root.querySelector<HTMLButtonElement>(
            `[data-step="${name === "next" ? "match" : "fix"}"] .culmen-data-import__${name}`,
          ),
        isThere,
      )
    )?.click();
};

export const mixedCustomers = {
  name: "customers.csv",
  content: `${header}
0012,Okafor Foods,ada@okafor.example,020 555 0134,Nigeria,"1,200.50",2024-03-09
0013,Lin Studio,grace@lin.example,,Bharat,900,2025-11-30
0014,Haddad & Sons,omar.haddad.example,,Bharat,1800,2023-06-01
0015,,office@silva.example,,Germany,250,2022-01-17
0016,Novak Press,grace@lin.example,,Deutschland,=1+1,2021-13-01
0017,Bäckerei Groß,info@gross.example,030 5550,Germany,640,2020-09-12
`,
} as const;

export const unmatchedCustomers = {
  name: "contacts.csv",
  content: `Company,Contact person,City
Okafor Foods,Ada,Lagos
Lin Studio,Grace,Pune
`,
} as const;

export const matchAsAgent = async (root: HTMLElement, operator: Operator): Promise<void> => {
  const agent = operator.agent({ id: "assistant", name: "Assistant" });
  const isThere = () => root.isConnected;
  await waitFor(() => root.querySelector('[data-step="match"]'), isThere);
  const tool = await waitFor(
    () => agent.tools().find(({ name }) => name === "matchCustomersColumns"),
    isThere,
  );
  await tool?.run({ matches: [{ column: 2, field: "email" }] });
};
