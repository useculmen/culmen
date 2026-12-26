import { dayOf } from "./days.ts";

const dayLength = 86_400_000;

export const modulo = (value: number, size: number) => ((value % size) + size) % size;

export const monthIndex = (day: number) => {
  const date = new Date(day * dayLength);
  return date.getUTCFullYear() * 12 + date.getUTCMonth();
};

export const startOfMonth = (index: number) => Date.UTC(0, index - 1900 * 12) / dayLength;

export const lastDayOfMonth = (day: number) => startOfMonth(monthIndex(day) + 1) - 1;

export const dayOfMonth = (day: number) => day - startOfMonth(monthIndex(day)) + 1;

export const monthOfDay = (day: number) => modulo(monthIndex(day), 12) + 1;

export const lengthOfMonth = (month: number) => new Date(Date.UTC(2000, month, 0)).getUTCDate();

export const lastRepeatDay = dayOf("9999-12-31")!;
