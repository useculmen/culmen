const objects = [
  "<< /Type /Catalog /Pages 2 0 R >>",
  "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
  "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
  "<< /Length 43 >>\nstream\nBT /F1 18 Tf 40 120 Td (Upload report) Tj ET\nendstream",
  "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
];

export const pdfFixture = () =>
  new Blob(
    [
      "%PDF-1.4\n",
      ...objects.map((body, index) => `${index + 1} 0 obj\n${body}\nendobj\n`),
      "trailer << /Root 1 0 R /Size 6 >>\n%%EOF",
    ],
    { type: "application/pdf" },
  );

export const htmlFixture = `<!doctype html>
<html lang="en">
  <head>
    <title>Upload report</title>
    <style>
      body { font-family: system-ui, sans-serif; margin: 0; padding: 24px; }
      button { font: inherit; padding: 8px 12px; }
    </style>
  </head>
  <body>
    <h1>Upload report</h1>
    <p>Failed uploads fell from 41 to 6 a day.</p>
    <button type="button">Retry one</button>
    <p id="left">6 left</p>
    <script>
      let left = 6;
      document.querySelector("button").onclick = () => {
        document.querySelector("#left").textContent = --left + " left";
      };
    </script>
  </body>
</html>
`;

export const csvFixture = `Day,Uploads,Failed,Note
Monday,"1,204",41,"Before the fix, with retries"
Tuesday,"1,310",12,
Wednesday,"1,287",6,After the fix
`;
