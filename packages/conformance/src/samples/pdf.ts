export interface PdfSheet {
  lines: readonly string[];
  size?: readonly [width: number, height: number];
  links?: readonly { line: number; to: number | string }[];
}

const escape = (text: string) => text.replaceAll(/[\\()]/g, (letter) => `\\${letter}`);

const top = (height: number, line: number) => height - 72 - line * 22;

const drawing = (lines: readonly string[], height: number) =>
  lines
    .map((line, index) => {
      const isTitle = line.startsWith("# ");
      const text = escape(isTitle ? line.slice(2) : line);
      return `BT /${isTitle ? "F2 18" : "F1 12"} Tf 72 ${top(height, index)} Td (${text}) Tj ET`;
    })
    .join("\n");

const pageOf = (index: number) => 5 + index * 2;

const linkTo = (to: number | string, line: number, height: number) => {
  const base = top(height, line);
  const target =
    typeof to === "string"
      ? `/A << /S /URI /URI (${escape(to)}) >>`
      : `/Dest [${pageOf(to - 1)} 0 R /Fit]`;
  return `<< /Type /Annot /Subtype /Link /Border [0 0 0] /Rect [72 ${base - 4} 320 ${base + 12}] ${target} >>`;
};

export const pdfFile = (sheets: readonly PdfSheet[]): Blob => {
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Kids [${sheets.map((_, index) => `${pageOf(index)} 0 R`).join(" ")}] /Count ${sheets.length} >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",
    ...sheets.flatMap(({ lines, size: [width, height] = [612, 792], links = [] }, index) => {
      const content = drawing(lines, height);
      const annotations = links.map(({ line, to }) => linkTo(to, line, height)).join(" ");
      return [
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Contents ${pageOf(index) + 1} 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Annots [${annotations}] >>`,
        `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
      ];
    }),
  ];
  let file = "%PDF-1.4\n";
  const starts = objects.map((body, index) => {
    const start = file.length;
    file += `${index + 1} 0 obj\n${body}\nendobj\n`;
    return start;
  });
  const table = starts.map((start) => `${String(start).padStart(10, "0")} 00000 n \n`).join("");
  const end = file.length;
  file += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${table}trailer\n<< /Root 1 0 R /Size ${objects.length + 1} >>\nstartxref\n${end}\n%%EOF\n`;
  return new Blob([file], { type: "application/pdf" });
};

export const agreementSheets: readonly PdfSheet[] = [
  {
    lines: [
      "# Hosting agreement",
      "",
      "This agreement is between Northwind Traders, the customer, and",
      "Fabrikam Hosting, the supplier. It starts on 1 March 2026 and",
      "runs for two years.",
      "",
      "# Contents",
      "",
      "1. Service and uptime",
      "2. Fees and payment",
      "3. Ending the agreement",
      "",
      "Current prices are at example.com/prices",
    ],
    links: [
      { line: 8, to: 2 },
      { line: 9, to: 3 },
      { line: 10, to: 4 },
      { line: 12, to: "https://example.com/prices" },
    ],
  },
  {
    lines: [
      "# 1. Service and uptime",
      "",
      "The supplier hosts the customer's application in two regions.",
      "The service is available for 99.9 percent of each month.",
      "",
      "Planned maintenance does not count when the supplier announces it",
      "at least five days before.",
      "",
      "If uptime falls below this level, the customer receives a credit",
      "of 10 percent of the monthly fee for each full hour of interrup-",
      "tion, up to half of that fee.",
    ],
  },
  {
    lines: [
      "# 2. Fees and payment",
      "",
      "The monthly fee is 4,800 euros. The supplier sends an invoice on",
      "the first working day of each month.",
      "",
      "The customer pays within 30 days. After that the supplier may",
      "charge interest of 1 percent per month on the open amount.",
      "",
      "The supplier may raise the fee once a year, by no more than",
      "3 percent, and tells the customer 60 days before.",
    ],
  },
  {
    lines: [
      "# 3. Ending the agreement",
      "",
      "Either side may end the agreement in writing with a notice",
      "period of 90 days. The customer keeps access until the last day.",
      "",
      "The customer may end it at once if the service is down for more",
      "than 24 hours in a row.",
      "",
      "Within 30 days of the end, the supplier returns all data and",
      "deletes every copy.",
    ],
  },
];

export const agreement = () => pdfFile(agreementSheets);

export const loadPdfLibrary = async () => {
  const library = await import("pdfjs-dist/legacy/build/pdf.mjs");
  library.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/legacy/build/pdf.worker.min.mjs",
    import.meta.url,
  ).href;
  return library;
};

export const agreementAnswer = [
  {
    text: "You get a credit of 10 percent of the monthly fee for each full hour that the service is down.",
    source: {
      id: "credit",
      title: "Hosting agreement, page 2",
      quote:
        "a credit of 10 percent of the monthly fee for each full hour of interruption, up to half of that fee",
    },
    page: 2,
  },
  {
    text: "You can also leave with 90 days of notice.",
    source: {
      id: "notice",
      title: "Hosting agreement, page 4",
      quote: "a notice period of 90 days",
    },
    page: 4,
  },
] as const;

export const agreementMarks = agreementAnswer.map(({ source, page }) => ({
  id: source.id,
  quote: source.quote,
  page,
}));
