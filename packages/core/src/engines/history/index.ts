export type { HistoryActor, HistoryChange, HistoryEntry } from "./entry.ts";
export { isOldestFirst } from "./entry.ts";
export {
  changeText,
  type ChangePart,
  type ChangeSides,
  type ChangeText,
  type HistoryFields,
} from "./change-text.ts";
export {
  restorableEntries,
  restorePreview,
  settleRestore,
  type KeptField,
  type RestoreAnswer,
  type RestoreOutcome,
  type RestorePreview,
} from "./restore.ts";
export {
  actorName,
  changeSentence,
  entryChanges,
  entryTime,
  historySections,
  isLongChange,
  keptFieldText,
  moreText,
  mostChanges,
  partsOf,
  restoredFieldText,
  restoredText,
  sidesOf,
  type HistoryRow,
  type HistoryTranslate,
} from "./view.ts";
export { historyActions, type HistoryAccess } from "./agent.ts";
