import { createZip, escapeXml, zipText } from "@culmen/core/engines/zip";

export interface SheetSample {
  readonly name: string;
  readonly rows: string;
  readonly state?: "hidden" | "veryHidden";
  readonly before?: string;
  readonly after?: string;
}

export interface SpreadsheetSample {
  readonly name: string;
  readonly sheets: readonly SheetSample[];
  readonly strings?: string;
  readonly formats?: readonly (number | string)[];
  readonly is1904?: boolean;
  readonly isUncalculated?: boolean;
  readonly replace?: Readonly<Record<string, string | undefined>>;
}

const main = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const links = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const packageLinks = "http://schemas.openxmlformats.org/package/2006/relationships";

const link = (id: string, type: string, target: string) =>
  `<Relationship Id="${id}" Type="${links}/${type}" Target="${target}"/>`;

const linksOf = (list: string) => `<Relationships xmlns="${packageLinks}">${list}</Relationships>`;

const firstOwnFormat = 164;

const stylesOf = (formats: readonly (number | string)[]) => {
  const own = formats.map((format, at) =>
    typeof format === "string"
      ? `<numFmt numFmtId="${firstOwnFormat + at}" formatCode="${escapeXml(format)}"/>`
      : "",
  );
  const cells = formats.map(
    (format, at) => `<xf numFmtId="${typeof format === "string" ? firstOwnFormat + at : format}"/>`,
  );
  return `<styleSheet xmlns="${main}"><numFmts>${own.join("")}</numFmts><cellXfs>${cells.join("")}</cellXfs></styleSheet>`;
};

export const sheetXml = ({ rows, before = "", after = "" }: Omit<SheetSample, "name">): string =>
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="${main}">${before}<sheetData>${rows}</sheetData>${after}</worksheet>`;

export const spreadsheetParts = ({
  sheets,
  strings,
  formats,
  is1904 = false,
  isUncalculated = false,
  replace = {},
}: Omit<SpreadsheetSample, "name">): Readonly<Record<string, string>> => {
  const parts: Record<string, string | undefined> = {
    "_rels/.rels": linksOf(link("rId1", "officeDocument", "xl/workbook.xml")),
    "xl/workbook.xml": `<workbook xmlns="${main}" xmlns:r="${links}"><workbookPr date1904="${is1904 ? 1 : 0}"/><sheets>${sheets.map(({ name, state }, at) => `<sheet name="${escapeXml(name)}" sheetId="${at + 1}"${state ? ` state="${state}"` : ""} r:id="rId${at + 1}"/>`).join("")}</sheets>${isUncalculated ? '<calcPr calcId="0" fullCalcOnLoad="1"/>' : ""}</workbook>`,
    "xl/_rels/workbook.xml.rels": linksOf(
      [
        ...sheets.map((_, at) =>
          link(`rId${at + 1}`, "worksheet", `worksheets/sheet${at + 1}.xml`),
        ),
        ...(strings === undefined ? [] : [link("strings", "sharedStrings", "sharedStrings.xml")]),
        ...(formats === undefined ? [] : [link("styles", "styles", "/xl/styles.xml")]),
      ].join(""),
    ),
    ...(strings !== undefined && {
      "xl/sharedStrings.xml": `<sst xmlns="${main}">${strings}</sst>`,
    }),
    ...(formats !== undefined && { "xl/styles.xml": stylesOf(formats) }),
    ...Object.fromEntries(
      sheets.map((sheet, at) => [`xl/worksheets/sheet${at + 1}.xml`, sheetXml(sheet)]),
    ),
    ...replace,
  };
  return Object.fromEntries(
    Object.entries(parts).filter((part): part is [string, string] => part[1] !== undefined),
  );
};

export const spreadsheetFile = async (sample: SpreadsheetSample): Promise<File> => {
  const parts = Object.entries(spreadsheetParts(sample));
  const entries = await Promise.all(parts.map(([name, text]) => zipText(name, text)));
  return new File([createZip(entries)], sample.name);
};

const words = (...texts: readonly string[]) =>
  texts.map((text) => `<c t="inlineStr"><is><t>${escapeXml(text)}</t></is></c>`).join("");

const number = (value: number | string, style = 0) => `<c s="${style}"><v>${value}</v></c>`;

const row = (cells: string, attributes = "") => `<row${attributes}>${cells}</row>`;

const header = row(
  words("Customer number", "Name", "Email", "Country", "Yearly spend", "Customer since"),
);

const sampleFormats = ["General", "00000", 14, 4] as const;

export const customerSheets: SpreadsheetSample = {
  name: "customers.xlsx",
  formats: sampleFormats,
  sheets: [
    {
      name: "This year",
      rows: [
        header,
        row(
          number(12, 1) +
            words("Okafor Foods", "ada@okafor.example", "Nigeria") +
            number(1200.5, 3) +
            number(45_360, 2),
        ),
        row(
          number(13, 1) +
            words("Lin Studio", "grace@lin.example", "India") +
            number("0.30000000000000004", 3) +
            number(45_991, 2),
          ' hidden="1"',
        ),
      ].join(""),
    },
    {
      name: "Last year",
      rows: [
        header,
        row(
          number(9, 1) +
            words("Haddad & Sons", "omar@haddad.example", "Germany") +
            number(800, 3) +
            number(44_995, 2),
        ),
      ].join(""),
    },
    { name: "Lists", state: "hidden", rows: row(words("Germany")) },
  ],
};

export const unsureCustomers: SpreadsheetSample = {
  name: "customers.xlsx",
  formats: sampleFormats,
  sheets: [
    {
      name: "Customers",
      rows: [
        header,
        row(
          number("1234567890123450") +
            words("Okafor Foods", "ada@okafor.example", "Nigeria") +
            '<c t="e"><f>B2/0</f><v>#DIV/0!</v></c>' +
            number(45_360, 2),
        ),
        row(
          number(13, 1) +
            words("Lin Studio", "grace@lin.example", "India") +
            "<c><f>SUM(E1:E2)</f></c>" +
            number(60, 2),
        ),
        row(
          number(14, 1) +
            words("Novak Press", "post@novak.example", "Germany") +
            number(640, 3) +
            number(44_816, 2),
        ),
      ].join(""),
    },
  ],
};
