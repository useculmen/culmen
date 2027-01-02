import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "FileViewer",
  category: "data-display",
  status: "beta",
  since: "0.5",
  summary:
    "Shows what is in a file: Markdown, HTML, PDF, CSV, code, plain text, an image, a video or audio. Any other file gets a download link.",
  behavior: [
    "`mediaType` decides how the file shows, and the ending of `fileName` decides when there is no media type or it says little, such as `text/plain`.",
    "Give the content as `text`, or as `src`: an address, or a Blob that the browser holds. Text, HTML and PDF from an address are fetched, so another site must allow it with CORS. Check an address that an agent wrote before you pass it.",
    '`view="source"` shows Markdown, HTML, CSV and SVG as code. Give it the view of ArtifactPanel for Preview and Source tabs. A file without readable source keeps its preview.',
    "HTML runs in a frame with no access to the page, its cookies or its storage. Its scripts run, but it loads nothing from the network, opens no window, follows no link to another page and sends no form. `domains` names the addresses it may load from, such as `https://cdn.example.com`, and can then also send data to.",
    "A content security policy does not stop every channel a script has, such as WebRTC. Treat what is in an HTML file as shared with its author.",
    "A page with a strict content security policy passes that policy on to the HTML, whose scripts may then not run. For HTML and PDF, such a policy must allow `blob:` in `frame-src`.",
    "While `streaming` is true, HTML and SVG show as code, so that half a page does not run. Markdown, CSV and code grow as `text` does.",
    "A PDF shows in the browser's own viewer, with its search, zoom and print. A browser without one, such as most on phones, offers the download instead.",
    "Give `pdf` the library that PdfViewer takes to show a PDF in PdfViewer instead, which works on every phone and opens at a cited passage. It also takes the `assets`, `marks`, `mark` and `onMarkChange` of PdfViewer.",
    "A file of text above about 1 MB offers the download instead. A long table shows only its start and says so.",
    "Each kind of file loads its part of the code when it first shows.",
    "In ArtifactPanel it fills the panel. Elsewhere HTML, PDF, images and video are `--culmen-file-viewer-height` high, and the rest is as high as its content.",
    "`fileKind` from `@culmen/core` says how a file shows, for an app that draws one kind itself.",
  ],
  parts: {
    root: { element: "div" },
    frame: { element: "iframe" },
    table: { element: "div" },
    more: { element: "p" },
    notice: { element: "div" },
    message: { element: "p" },
  },
  props: {},
  other: {
    fileName: "The file name, whose extension helps to tell its kind; it also names the preview",
    mediaType:
      "The MIME type, which decides the kind over the file name unless it is vague, such as text/plain",
    text: "The content, when the app has it; more than 1,000,000 characters of a text file show a download link instead",
    src: "The file as an address or a Blob, used when text is not given",
    alt: "The alternative text of an image or a video; default fileName",
    view: '"source" shows Markdown, HTML, CSV and SVG as code; any other value shows the preview',
    streaming:
      "Whether the content is still arriving, so HTML and SVG show as code until it is done",
    domains:
      "Addresses an HTML file may load from and send data to, such as https://cdn.example.com; none by default",
    pdf: "The library of PdfViewer, with its assets and marks, to show a PDF in PdfViewer and not in the browser's own viewer",
  },
  spoken: {
    "The file cannot be shown": {
      says: { holds: "What went wrong" },
      priority: "next",
      level: "quiet",
    },
  },
  markup: {
    html: '<div class="culmen-file-viewer" data-kind="other" data-state="unsupported"><div class="culmen-file-viewer__notice"><svg class="culmen-icon" data-size="lg" aria-hidden="true"><use href="#file-type-word"></use></svg><p class="culmen-file-viewer__message" role="status">report.docx has no preview.</p><a class="culmen-link" data-tone="accent" data-underline="always" href="https://example.com/report.docx" download="report.docx" target="_blank" rel="noopener noreferrer">Download</a></div></div>',
    slots: {},
    attributes: {},
  },
  dataAttributes: ["data-kind", "data-state"],
  cssVars: ["--culmen-file-viewer-height", "--culmen-file-viewer-border"],
  keyboard: {
    Tab: "move into the page, the PDF, the table or the player, and out of it again",
    "ArrowDown / ArrowUp / ArrowRight / ArrowLeft": "scroll the focused table",
  },
  a11y: {
    role: "none",
    wcag: ["1.1.1", "1.3.1", "1.4.3", "1.4.10", "2.1.1", "2.1.2", "2.4.7", "4.1.2", "4.1.3"],
  },
  searchWords: ["pdf viewer", "document viewer"],
  useWhen: [
    "An agent made a file or a person attached one, and people read it without leaving the page",
    "The content of ArtifactPanel is a file whose type is known only when it arrives",
  ],
  doNotUseWhen: [
    "The file is always a PDF: use PdfViewer",
    "A small picture stands for a file beside its name: use FilePreview",
    "People look through several images: use MediaViewer",
    "An MCP server sends the interface of a tool: use McpAppFrame",
    "People sort, filter or edit the rows: use DataTable or DataGrid",
  ],
});
