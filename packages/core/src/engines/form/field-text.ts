import { pickedDateFormat } from "../../date-format.ts";
import { translateGroup } from "../../translate.ts";
import { plainSpaces } from "../time/plain-spaces.ts";
import type { Field } from "./fields.ts";
import { formTexts, optionsOf, ownValue, settledValue, type FormTranslate } from "./values.ts";

const dayTime = (day: unknown) => {
  const time = typeof day === "string" ? Date.parse(`${day}T00:00:00Z`) : Number.NaN;
  return Number.isNaN(time) ? undefined : time;
};

const listText = (parts: readonly string[], locale: string | undefined) =>
  new Intl.ListFormat(locale, { type: "unit", style: "short" }).format(
    parts.filter((part) => part !== ""),
  );

const customText = (value: unknown, locale: string | undefined): string => {
  if (typeof value === "string") return value;
  if (typeof value === "number") return new Intl.NumberFormat(locale).format(value);
  if (Array.isArray(value))
    return listText(
      value.map((one) => customText(one, locale)),
      locale,
    );
  const name = typeof value === "object" && value !== null && "name" in value ? value.name : "";
  return typeof name === "string" ? name : "";
};

export const fieldText = (
  field: Field,
  value: unknown,
  locale?: string,
  t: FormTranslate = translateGroup(formTexts, locale),
  timeZone?: string,
): string => {
  const given = settledValue(field, value);
  if (given === undefined) return "";
  switch (field.type) {
    case "boolean":
      return t(given === true ? "form.yes" : "form.no");
    case "password":
      return t("form.hidden");
    case "number":
    case "integer":
      return typeof given === "number" ? new Intl.NumberFormat(locale).format(given) : `${given}`;
    case "choice":
      return optionsOf(field).find((option) => option.value === given)?.label ?? `${given}`;
    case "choices":
      return listText(
        (given as readonly unknown[]).map(
          (one) => optionsOf(field).find((option) => option.value === one)?.label ?? `${one}`,
        ),
        locale,
      );
    case "date": {
      const time = dayTime(given);
      return time === undefined
        ? `${given}`
        : pickedDateFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(time);
    }
    case "date-time": {
      const time = Date.parse(`${given}`);
      return Number.isNaN(time)
        ? `${given}`
        : plainSpaces(
            pickedDateFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone }).format(
              time,
            ),
          );
    }
    case "date-range": {
      const [start, end] = given as readonly unknown[];
      const from = dayTime(start);
      const to = dayTime(end);
      return from === undefined || to === undefined || to < from
        ? [start, end].filter(Boolean).join(" – ")
        : plainSpaces(
            pickedDateFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).formatRange(
              from,
              to,
            ),
          );
    }
    case "custom":
      return customText(given, locale);
    case "list":
      return (given as readonly unknown[])
        .map((row) =>
          listText(
            field.fields.map((one) => fieldText(one, ownValue(row, one.name), locale, t, timeZone)),
            locale,
          ),
        )
        .join("; ");
    default:
      return `${given}`;
  }
};
