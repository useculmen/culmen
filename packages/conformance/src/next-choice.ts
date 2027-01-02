import { userEvent } from "vitest/browser";

export async function pressNextChoice(select: HTMLSelectElement) {
  select.focus();
  await userEvent.keyboard("{ArrowDown}");
  if (select.matches(":open")) await userEvent.keyboard("{ArrowDown}{Enter}");
}
