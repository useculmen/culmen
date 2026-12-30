"use client";

import { markdownMessages } from "@culmen/core";
import { useMessages } from "../locale/locale.tsx";

export function TaskMark({ checked }: { checked: boolean }) {
  const { t } = useMessages(markdownMessages);
  return (
    <input
      type="checkbox"
      disabled
      checked={checked}
      aria-label={checked ? t("markdown.taskDone") : t("markdown.taskNotDone")}
    />
  );
}
