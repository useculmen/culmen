import { htmlToMarkdown } from "@culmen/core/engines/paste";
import { expect, test } from "vitest";

test.each([
  ["bold and italic", "<p>Ship <b>it</b> <em>now</em></p>", "Ship **it** _now_"],
  ["spaces stay outside the marks", "one<b> two </b>three", "one **two** three"],
  [
    "a wrapper that turns bold off",
    '<b style="font-weight:normal"><p><span style="font-weight:700">Plan</span> for May</p></b>',
    "**Plan** for May",
  ],
  [
    "neighbors with the same style",
    '<span style="font-weight:700">One </span><span style="font-weight:700">two</span>',
    "**One two**",
  ],
  [
    "web addresses only",
    '<a href="https://a.test/x_(1)">Docs</a> <a href="javascript:alert(1)">run</a>',
    "[Docs](https://a.test/x_%281%29) run",
  ],
  [
    "an address as its own name",
    '<a href="https://a.test/">https://a.test/</a>',
    "https://a.test/",
  ],
  ["headings and paragraphs", "<h2>Plan</h2><p>One</p><p>Two</p>", "## Plan\n\nOne\n\nTwo"],
  [
    "nested lists",
    "<ul><li><p>One</p><ol><li>Deep</li><li>Deeper</li></ol></li><li>Two</li></ul>",
    "- One\n  1. Deep\n  2. Deeper\n- Two",
  ],
  ["a quote", "<blockquote><p>One</p><p>Two</p></blockquote>", "> One\n>\n> Two"],
  [
    "code",
    "Run <code>pnpm check</code><pre>a\n  b\n</pre>",
    "Run `pnpm check`\n\n```\na\n  b\n```",
  ],
  [
    "a table",
    "<table><tr><th>Name</th><th>Seats</th></tr><tr><td>Ada</td><td>2</td></tr></table>",
    "| Name | Seats |\n| --- | --- |\n| Ada | 2 |",
  ],
  [
    "code with line breaks",
    "<pre>int a = 1;<br>int b = 2;</pre>",
    "```\nint a = 1;\nint b = 2;\n```",
  ],
  [
    "kept lines and spaces",
    '<span style="white-space: pre-wrap">One\nTwo  wide\n  <b>Three</b> </span>',
    "One\nTwo  wide\n  **Three**",
  ],
  [
    "cells with paragraphs and lists",
    "<table><tr><td><p>One</p><p>Two</p></td><td><ul><li>a</li><li>b</li></ul></td></tr></table>",
    "| One Two | - a - b |\n| --- | --- |",
  ],
  [
    "tables that only lay out a page",
    "<table><tr><td><table><tr><td><p>Hello</p></td></tr></table></td></tr></table>",
    "Hello",
  ],
  ["one cell", "<table><tr><td>42</td></tr></table>", "42"],
  [
    "a caption",
    "<table><caption>Seats</caption><tr><td>Ada</td><td>2</td></tr></table>",
    "Seats\n\n| Ada | 2 |\n| --- | --- |",
  ],
  [
    "a nested list beside its item",
    "<ol><li>One</li><ol><li>Deep</li></ol><li>Two</li></ol>",
    "1. One\n   1. Deep\n2. Two",
  ],
  [
    "a list from a word processor",
    `<p style="mso-list:l0 level1 lfo1"><span style="mso-list:Ignore">\u00B7<span>&nbsp;&nbsp;</span></span><b>One</b></p><p style="mso-list:l0 level2 lfo1"><span style="mso-list:Ignore">1.&nbsp;</span>Two</p><p>After</p>`,
    "- **One**\n   1. Two\n\nAfter",
  ],
  ["part of a word", "un<i>believ</i>able", "un*believ*able"],
  [
    "a name that would read as a mention",
    '<a href="https://a.test/ada">@ada</a>',
    "@ada (https://a.test/ada)",
  ],
  [
    "a linked card",
    '<a href="https://a.test/"><h3>Plan</h3><p>For May</p></a>',
    "[Plan For May](https://a.test/)",
  ],
  [
    "code copied from an editor, left to its plain text",
    '<div style="white-space: pre;"><div>def f():</div><div>  <span style="font-style: italic"># note</span></div></div>',
    "",
  ],
  ["lines", "<div>One</div><div>Two<br>Three</div>", "One\nTwo\nThree"],
  ["no scripts or styles", "<style>p{}</style><script>x()</script><p>Text</p>", "Text"],
])("turns %s into Markdown", (_name, html, markdown) => {
  expect(htmlToMarkdown(html)).toBe(markdown);
});
