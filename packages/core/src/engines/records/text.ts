import { dataGridMessages } from "../../messages/data-grid.ts";
import { filterMessages } from "../../messages/filter.ts";
import { recordListMessages } from "../../messages/record-list.ts";
import { translateGroup, type TranslateGroup } from "../../translate.ts";
import { gridViewText } from "../grid/view-text.ts";
import type { GridColumn } from "../grid/view.ts";
import {
  isRecordViewChanged,
  recordView,
  type RecordArrangement,
  type RecordView,
  type SavedRecordView,
} from "./view.ts";

const messages = { ...dataGridMessages, ...filterMessages, ...recordListMessages };

export interface RecordViewTextOptions {
  views?: readonly SavedRecordView[];
  base?: Partial<RecordArrangement>;
  t?: TranslateGroup<typeof messages>;
  locale?: string;
}

export const recordViewText = <T extends object>(
  columns: readonly GridColumn<T>[],
  { views = [], base, locale, t = translateGroup(messages, locale) }: RecordViewTextOptions = {},
): ((view: RecordView) => string) => {
  const arranged = gridViewText(columns, {
    views: views.map(({ id, label }) => ({ ...recordView(views, id, base), label })),
    t,
    ...(locale !== undefined && { locale }),
  });
  return (view) => {
    const saved = views.find(({ id }) => id === view.view);
    const first = saved && !isRecordViewChanged(view, views, base) ? saved.label : arranged(view);
    const query = view.query.trim();
    return query === ""
      ? first
      : t("dataGrid.viewParts", { first, second: t("recordList.searchedFor", { query }) });
  };
};
