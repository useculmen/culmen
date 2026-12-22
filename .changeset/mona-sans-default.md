---
"@culmen/tokens": minor
"@culmen/css": minor
"@culmen/mcp": patch
---

`@culmen/tokens/theme.css` now loads Mona Sans, the typeface the tokens name, so Culmen looks the same everywhere with no font setup. Large text is drawn tighter, italics and other widths download only when a page uses them, and text keeps its place while the font loads. OTPField tells a capital I from a small l.

To keep another typeface, override `--culmen-font-family-text` and `--culmen-font-family-heading`, and the browser downloads no Mona Sans file. A build that runs esbuild directly needs `--loader:.woff2=file`.
