import { whiteboardColors, type WhiteboardColor, type WhiteboardPoint } from "./contract.ts";
import type { Translate } from "./menu.ts";

export interface WhiteboardPerson {
  id: string;
  name: string;
  color?: WhiteboardColor;
  pointer?: WhiteboardPoint | null;
  selection?: readonly string[];
}

export const pointerOf = ({ pointer }: WhiteboardPerson) =>
  pointer && Number.isFinite(pointer.x) && Number.isFinite(pointer.y) ? pointer : undefined;

export const personArrow = "M1 1l4.5 13 2.6-5.4 5.4-2.6z";

const colorsOfPeople = whiteboardColors.filter((color) => color !== "gray");

export const colorOfPerson = ({
  id,
  color,
}: Pick<WhiteboardPerson, "id" | "color">): WhiteboardColor => {
  if (color) return color;
  let sum = 0;
  for (const letter of id) sum = (sum * 31 + letter.codePointAt(0)!) % 1_000_003;
  return colorsOfPeople[sum % colorsOfPeople.length]!;
};

export const namesBySelected = (people: readonly WhiteboardPerson[]): Record<string, string[]> => {
  const names = new Map<string, string[]>();
  for (const { name, selection = [] } of people)
    for (const id of new Set(selection)) names.set(id, [...(names.get(id) ?? []), name]);
  return Object.fromEntries(names);
};

export const labelWithNames = (
  label: string,
  id: string,
  names: Record<string, string[]>,
  t: Translate,
  locale?: string,
) =>
  Object.hasOwn(names, id)
    ? t("whiteboard.selectedBy", {
        label,
        names: new Intl.ListFormat(locale, { type: "conjunction" }).format(names[id]!),
      })
    : label;
