import { createZip, createZipEntry, escapeXml, zipText } from "../zip/index.ts";
import type { ExportColumn, ExportTable, ExportValue, ExportWriter } from "./index.ts";
import { dayText, isUsable } from "./values.ts";

const longestText = 32_767;
const longestSheetName = 31;
const deepestOutline = 7;
const dayLength = 86_400_000;
const unixEpoch = 25_569;
const firstMarch1900 = 61;
const lastDay = 2_958_466;
const longestNumber = 12;
const narrowest = 10;
const widestFit = 50;
const widest = 255;

const declaration = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const main = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const packageRelationships = "http://schemas.openxmlformats.org/package/2006/relationships";
const relationships = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const spreadsheet = "application/vnd.openxmlformats-officedocument.spreadsheetml";

const contentTypes = `${declaration}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${spreadsheet}.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${spreadsheet}.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${spreadsheet}.styles+xml"/></Types>`;

const packageLinks = `${declaration}<Relationships xmlns="${packageRelationships}"><Relationship Id="rId1" Type="${relationships}/officeDocument" Target="xl/workbook.xml"/></Relationships>`;

const workbookLinks = `${declaration}<Relationships xmlns="${packageRelationships}"><Relationship Id="rId1" Type="${relationships}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${relationships}/styles" Target="styles.xml"/></Relationships>`;

const workbook = (sheet: string) =>
  `${declaration}<workbook xmlns="${main}" xmlns:r="${relationships}"><bookViews><workbookView/></bookViews><sheets><sheet name="${escapeXml(sheet)}" sheetId="1" r:id="rId1"/></sheets></workbook>`;

const formats = { general: 0, day: 14, time: 22 } as const;
const alignments = [undefined, "start", "end"] as const;

type CellFormat = keyof typeof formats;

const formatNames = Object.keys(formats) as CellFormat[];

const styleOf = (isBold: boolean, format: CellFormat, align: ExportColumn["align"]) =>
  (isBold ? formatNames.length * alignments.length : 0) +
  formatNames.indexOf(format) * alignments.length +
  alignments.indexOf(align);

const cellStyles = [false, true].flatMap((isBold) =>
  formatNames.flatMap((format) =>
    alignments.map((align) => {
      const number = format === "general" ? "" : ' applyNumberFormat="1"';
      const open = `<xf numFmtId="${formats[format]}" fontId="${isBold ? 1 : 0}" fillId="0" borderId="0" xfId="0"${number}${isBold ? ' applyFont="1"' : ""}`;
      return align
        ? `${open} applyAlignment="1"><alignment horizontal="${align === "end" ? "right" : "left"}"/></xf>`
        : `${open}/>`;
    }),
  ),
);

const font = '<sz val="11"/><name val="Calibri"/><family val="2"/>';

const styles = `${declaration}<styleSheet xmlns="${main}"><fonts count="2"><font>${font}</font><font><b/>${font}</font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${cellStyles.length}">${cellStyles.join("")}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

const sheetName = (name: string) => {
  const cleaned = name
    .toWellFormed()
    .replaceAll(/[\s\p{Cc}\\/?*:[\]\uFFFE\uFFFF]+/gu, " ")
    .trim();
  const cut = cleaned
    .slice(0, longestSheetName)
    .toWellFormed()
    .replaceAll(/^'+|'+$/g, "")
    .trim();
  return cut === "" ? "Sheet1" : cut.toLowerCase() === "history" ? `${cut} 1` : cut;
};

const columnLetters = (at: number): string =>
  (at < 26 ? "" : columnLetters(Math.floor(at / 26) - 1)) + String.fromCodePoint(65 + (at % 26));

const hasOuterSpace = /^\s|\s$/;

const preserved = ' xml:space="preserve"';

const storedText = (text: string) =>
  escapeXml(text.replaceAll(/\r\n?/g, "\n").replaceAll(/_(?=x[\da-f]{4}_)/gi, "_x005F_"));

const serialOf = (date: Date, isDay: boolean): number | undefined => {
  const time = date.getTime() - (isDay ? 0 : date.getTimezoneOffset() * 60_000);
  const days = time / dayLength + unixEpoch;
  const serial = days < firstMarch1900 ? days - 1 : days;
  if (serial < 1 || serial >= lastDay) return undefined;
  return isDay ? Math.floor(serial) : serial;
};

const widthInCharacters = (rem: number) => (rem * 16) / 7;

export const createXlsxWriter = ({ name, columns }: ExportTable): ExportWriter => {
  const sheet = createZipEntry("xl/worksheets/sheet1.xml");
  const letters = columns.map((_, at) => columnLetters(at));
  const fits = columns.map(({ header, width }) => (width === undefined ? header.length : 0));
  let lines = 0;
  let cutCells = 0;
  let base = 0;
  let deepest = 0;

  const cell = (value: ExportValue, at: number, isBold: boolean): string => {
    if (value === null || !isUsable(value)) return "";
    const { align, type, width } = columns[at]!;
    const open = (format: CellFormat) => {
      const style = styleOf(isBold, format, align);
      return `<c r="${letters[at]}${lines}"${style === 0 ? "" : ` s="${style}"`}`;
    };
    const fit = (length: number) => {
      fits[at] = Math.max(fits[at]!, length);
    };
    if (typeof value === "boolean") return `${open("general")} t="b"><v>${value ? 1 : 0}</v></c>`;
    if (typeof value === "number") {
      const text = String(value);
      fit(Math.min(text.length, longestNumber));
      return `${open("general")}><v>${text}</v></c>`;
    }
    const isDay = type === "date";
    if (value instanceof Date) {
      const serial = serialOf(value, isDay);
      if (serial === undefined)
        return cell(isDay ? dayText(value) : value.toISOString(), at, isBold);
      fit(isDay ? 10 : 16);
      return `${open(isDay ? "day" : "time")}><v>${serial}</v></c>`;
    }
    const text = value.slice(0, longestText);
    if (text !== value) cutCells += 1;
    if (width === undefined && !isBold) fit(text.length);
    return `${open("general")} t="inlineStr"><is><t${hasOuterSpace.test(text) ? preserved : ""}>${storedText(text)}</t></is></c>`;
  };

  const line = (cells: readonly ExportValue[], outline: number, isBold: boolean): string => {
    lines += 1;
    deepest = Math.max(deepest, outline);
    const filled = columns.map((_, at) => cell(cells[at] ?? null, at, isBold)).join("");
    return `<row r="${lines}"${outline > 0 ? ` outlineLevel="${outline}"` : ""}>${filled}</row>`;
  };

  const headerLine = line(
    columns.map(({ header }) => header),
    0,
    true,
  );
  const started = sheet.write(`<sheetData>${headerLine}`);

  const columnWidths = () => {
    if (columns.length === 0) return "";
    const entries = columns.map(({ width }, at) => {
      const fit = Math.min(widestFit, Math.max(width === undefined ? narrowest : 0, fits[at]! + 2));
      const wanted = Math.max(fit, width === undefined ? 0 : widthInCharacters(width));
      const size = Math.min(widest, Math.round(wanted * 100) / 100);
      return `<col min="${at + 1}" max="${at + 1}" width="${size}" customWidth="1"/>`;
    });
    return `<cols>${entries.join("")}</cols>`;
  };

  const head = () => {
    const last = `${letters.at(-1) ?? "A"}${lines}`;
    const outline = deepest > 0 ? ` outlineLevelRow="${deepest}"` : "";
    return `${declaration}<worksheet xmlns="${main}"><sheetPr><outlinePr summaryBelow="0"/></sheetPr><dimension ref="A1${last === "A1" ? "" : `:${last}`}"/><sheetViews><sheetView tabSelected="1" workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"${outline}/>${columnWidths()}`;
  };

  return {
    write: async (rows) => {
      await started;
      const text = rows.map(({ cells, kind, level = 1 }) => {
        if (kind === "group") base = level;
        const outline = Math.max(0, level - 1) + (kind === undefined ? base : 0);
        return line(cells, Math.min(deepestOutline, outline), kind !== undefined);
      });
      await sheet.write(text.join(""));
    },
    finish: async () => {
      await started;
      await sheet.write("</sheetData></worksheet>");
      const entries = await Promise.all([
        zipText("[Content_Types].xml", contentTypes),
        zipText("_rels/.rels", packageLinks),
        zipText("xl/workbook.xml", workbook(sheetName(name))),
        zipText("xl/_rels/workbook.xml.rels", workbookLinks),
        zipText("xl/styles.xml", styles),
        sheet.finish(head()),
      ]);
      return { file: createZip(entries, `${spreadsheet}.sheet`), cutCells };
    },
  };
};
