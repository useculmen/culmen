import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "QrCode",
  category: "data-display",
  status: "beta",
  since: "0.5",
  summary:
    "A QR code that a phone can scan to open a link, set up two-step sign-in, join a network or pay.",
  behavior: [
    "The code is always black on white with a clear margin of four modules, in dark mode, in forced colors and in print too, because many scanners cannot read anything else.",
    "It grows when its value is long, so that each module stays at least 0.1875rem wide. A container that is narrower than that still shrinks it.",
    "A logo covers at most a quarter of the width and height, and the code then carries the strongest error correction, so it reads back without the part under the logo. A web address or other text over 1,273 bytes needs that space, so its code has no logo.",
    "Text over 2,953 bytes does not fit in any QR code and throws an error, though digits alone take less space. Keep values far shorter, because a dense code is slow to scan.",
    "A person who uses a screen reader, or who is already on their phone, cannot scan the code. Its label says what the code does, and the page offers the same thing beside it as a link or as text to copy.",
  ],
  parts: {
    root: { element: "svg" },
    background: { element: "rect" },
    modules: { element: "path" },
    logo: { element: "image" },
  },
  props: {},
  data: {
    value: {
      type: "string",
      required: true,
      holds: "What the code says when it is scanned, usually a full web address",
    },
    label: {
      type: "string",
      required: true,
      holds: "What scanning the code does, for screen readers",
    },
    logo: { type: "url", loads: "image", holds: "A square picture for the middle of the code" },
  },
  markup: {
    html: '<svg class="culmen-qr-code" style="--culmen-qr-code-modules: 37;" viewBox="0 0 37 37" role="img" aria-label="QR code that opens your invitation"><rect class="culmen-qr-code__background" width="100%" height="100%" fill="#ffffff"></rect><path class="culmen-qr-code__modules" d="M4 4h7v1H4zM16 4h1v1H16zM18 4h1v1H18zM23 4h1v1H23zM26 4h7v1H26zM4 5h1v1H4zM10 5h1v1H10zM13 5h3v1H13zM20 5h1v1H20zM22 5h1v1H22zM26 5h1v1H26zM32 5h1v1H32zM4 6h1v1H4zM6 6h3v1H6zM10 6h1v1H10zM13 6h1v1H13zM15 6h1v1H15zM18 6h2v1H18zM21 6h4v1H21zM26 6h1v1H26zM28 6h3v1H28zM32 6h1v1H32zM4 7h1v1H4zM6 7h3v1H6zM10 7h1v1H10zM13 7h5v1H13zM20 7h1v1H20zM22 7h1v1H22zM26 7h1v1H26zM28 7h3v1H28zM32 7h1v1H32zM4 8h1v1H4zM6 8h3v1H6zM10 8h1v1H10zM13 8h1v1H13zM15 8h2v1H15zM21 8h2v1H21zM26 8h1v1H26zM28 8h3v1H28zM32 8h1v1H32zM4 9h1v1H4zM10 9h1v1H10zM12 9h2v1H12zM19 9h2v1H19zM23 9h1v1H23zM26 9h1v1H26zM32 9h1v1H32zM4 10h7v1H4zM12 10h1v1H12zM14 10h1v1H14zM16 10h1v1H16zM18 10h1v1H18zM20 10h1v1H20zM22 10h1v1H22zM24 10h1v1H24zM26 10h7v1H26zM16 11h2v1H16zM19 11h4v1H19zM4 12h1v1H4zM7 12h1v1H7zM9 12h2v1H9zM12 12h4v1H12zM18 12h1v1H18zM20 12h1v1H20zM23 12h1v1H23zM25 12h1v1H25zM27 12h1v1H27zM4 13h2v1H4zM7 13h2v1H7zM13 13h1v1H13zM15 13h1v1H15zM17 13h1v1H17zM19 13h4v1H19zM24 13h1v1H24zM26 13h1v1H26zM29 13h1v1H29zM32 13h1v1H32zM7 14h8v1H7zM16 14h4v1H16zM23 14h1v1H23zM27 14h5v1H27zM6 15h2v1H6zM12 15h1v1H12zM16 15h2v1H16zM20 15h1v1H20zM25 15h1v1H25zM27 15h2v1H27zM30 15h2v1H30zM10 16h3v1H10zM15 16h1v1H15zM18 16h2v1H18zM21 16h1v1H21zM23 16h4v1H23zM29 16h1v1H29zM31 16h2v1H31zM4 17h1v1H4zM6 17h1v1H6zM11 17h1v1H11zM13 17h1v1H13zM17 17h5v1H17zM23 17h1v1H23zM25 17h1v1H25zM4 18h1v1H4zM7 18h2v1H7zM10 18h1v1H10zM12 18h1v1H12zM15 18h1v1H15zM17 18h2v1H17zM21 18h1v1H21zM24 18h2v1H24zM28 18h5v1H28zM6 19h2v1H6zM13 19h1v1H13zM15 19h1v1H15zM19 19h1v1H19zM21 19h5v1H21zM27 19h1v1H27zM29 19h1v1H29zM31 19h1v1H31zM4 20h1v1H4zM7 20h2v1H7zM10 20h2v1H10zM15 20h1v1H15zM17 20h1v1H17zM21 20h2v1H21zM24 20h2v1H24zM31 20h1v1H31zM12 21h2v1H12zM17 21h5v1H17zM25 21h3v1H25zM29 21h1v1H29zM32 21h1v1H32zM4 22h1v1H4zM7 22h1v1H7zM10 22h1v1H10zM14 22h1v1H14zM18 22h4v1H18zM25 22h2v1H25zM28 22h1v1H28zM31 22h2v1H31zM9 23h1v1H9zM11 23h1v1H11zM13 23h1v1H13zM18 23h1v1H18zM21 23h4v1H21zM26 23h3v1H26zM31 23h2v1H31zM4 24h1v1H4zM6 24h3v1H6zM10 24h1v1H10zM13 24h3v1H13zM19 24h2v1H19zM22 24h7v1H22zM30 24h1v1H30zM12 25h4v1H12zM18 25h2v1H18zM21 25h4v1H21zM28 25h1v1H28zM30 25h3v1H30zM4 26h7v1H4zM14 26h3v1H14zM20 26h2v1H20zM24 26h1v1H24zM26 26h1v1H26zM28 26h1v1H28zM31 26h1v1H31zM4 27h1v1H4zM10 27h1v1H10zM12 27h2v1H12zM18 27h2v1H18zM22 27h1v1H22zM24 27h1v1H24zM28 27h3v1H28zM32 27h1v1H32zM4 28h1v1H4zM6 28h3v1H6zM10 28h1v1H10zM13 28h1v1H13zM20 28h2v1H20zM24 28h5v1H24zM31 28h1v1H31zM4 29h1v1H4zM6 29h3v1H6zM10 29h1v1H10zM12 29h1v1H12zM14 29h2v1H14zM21 29h1v1H21zM23 29h4v1H23zM28 29h3v1H28zM32 29h1v1H32zM4 30h1v1H4zM6 30h3v1H6zM10 30h1v1H10zM14 30h2v1H14zM28 30h3v1H28zM32 30h1v1H32zM4 31h1v1H4zM10 31h1v1H10zM13 31h1v1H13zM16 31h1v1H16zM21 31h1v1H21zM23 31h2v1H23zM26 31h1v1H26zM31 31h1v1H31zM4 32h7v1H4zM12 32h3v1H12zM16 32h1v1H16zM20 32h3v1H20zM24 32h1v1H24zM26 32h4v1H26zM31 32h1v1H31z" fill="#000000"></path></svg>',
    slots: {},
    attributes: {},
  },
  dataAttributes: [],
  cssVars: ["--culmen-qr-code-size"],
  keyboard: {},
  a11y: { role: "img", wcag: ["1.1.1", "1.4.11"] },
  searchWords: ["barcode"],
  useWhen: [
    "Moving a person from this screen to their phone, such as to sign in, install an app or join a call",
    "Setting up two-step sign-in, with the setup key beside it as text to copy",
    "Something that is printed or shown on a shared screen, where nobody can press a link",
  ],
  doNotUseWhen: [
    "The person can finish on the device they are using: use Link or Button",
    "It would be the only way to reach the content: put a link or the text beside it",
    "The value is not ready yet: show Skeleton until it is, because an empty value draws a blank square",
  ],
});
