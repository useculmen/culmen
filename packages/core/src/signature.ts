export type Signature =
  | { readonly type: "drawn"; readonly path: string }
  | { readonly type: "typed"; readonly text: string };

export const signatureSize = { width: 600, height: 200 } as const;

export interface StrokePoint {
  x: number;
  y: number;
}

const round = (value: number) => Math.round(value * 10) / 10;

export function strokePath(points: readonly StrokePoint[]): string {
  const [first, ...rest] = points;
  if (!first) return "";
  const start = `M${round(first.x)} ${round(first.y)}`;
  if (rest.length === 0) return `${start}l0 0`;
  let path = start;
  let from = first;
  for (const point of rest) {
    path += `Q${round(from.x)} ${round(from.y)} ${round((from.x + point.x) / 2)} ${round((from.y + point.y) / 2)}`;
    from = point;
  }
  return `${path}L${round(from.x)} ${round(from.y)}`;
}

export const withoutLastStroke = (path: string) =>
  path.slice(0, Math.max(0, path.lastIndexOf("M")));

const escapes: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
};

const escapeText = (text: string) => text.replaceAll(/[&<>"]/g, (character) => escapes[character]!);

export function signatureSvg(signature: Signature, { color = "#000000" } = {}): string {
  const { width, height } = signatureSize;
  const mark =
    signature.type === "drawn"
      ? `<path d="${escapeText(signature.path)}" fill="none" stroke="${escapeText(color)}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`
      : `<text x="${width / 2}" y="${height * 0.6}" fill="${escapeText(color)}" font-family="cursive" font-size="56" text-anchor="middle">${escapeText(signature.text)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">${mark}</svg>`;
}
