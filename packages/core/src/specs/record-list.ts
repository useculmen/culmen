import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "RecordList",
  category: "data-display",
  status: "beta",
  since: "0.7",
  summary:
    "The screen around a DataTable or a DataGrid: saved views, a search field, groups, filters, actions on the selected rows, and what shows while rows load, fail or do not match. The whole arrangement is one value that an app can keep in the address or give to an agent.",
  behavior: [
    "The app draws the table itself: children gets the props that RecordList decides, and the app spreads them over a DataTable, or over a DataGrid with grid. So an app loads only the table it uses, and adds what it wants after the spread, such as columnChoice, columnMove or exportFormats.",
    "Everything a person arranges is one RecordView: the saved view, the query, filters, sorts, the group, hidden columns, the order and widths of columns, the page and the page size. Pass view and onViewChange to own it, such as with urlRecordView to keep it in one part of the address. Without view, RecordList keeps it. An app may apply the view late: until then the next change builds on the newest view that onViewChange got. An app that refuses a view calls details.cancel(), because RecordList takes a view that is neither applied nor canceled as still on its way.",
    "RecordList shows any view it is given, also one that an agent wrote, and never corrects it. The one exception is a page that no longer exists: once the rows are there, onViewChange gets the last page. With offerGrid, pass filtersOf with recordFilters and changeView with changeRecordView, so that an agent reads the rows that the search leaves.",
    "A search, a filter, a sort, a group or a page size goes to page 1. Opening a saved view clears the search, because a saved view holds no query. Give each saved view a pageSize when 10 rows are too few. Without views, defaultView is what Reset view goes back to.",
    "While the arrangement differs from its saved view, View changed shows with Reset view, and with onViewsChange also Save view, which gets the views with the arrangement in the open one. A query or a page does not count as a change, and neither does a column that is moved and moved back.",
    "The search field shows with searchKeys and finds rows where any of those columns contains the text. It waits 300 ms before it asks a source, and not at all for rows in memory.",
    "rows are in memory, and DataTable filters, sorts and pages them. loading, loadFailed, outdated and onRetry say how their load went. They are flat: RecordList counts and searches only the rows it is given, so do not add getSubRows to the DataTable. source answers for one page at a time, is asked again when it says that it changed, and needs none of these props.",
    "The first load shows the placeholder rows of the table. A later one keeps the rows. When it fails, a warning says that they may be out of date, with Try again.",
    "No rows without a query and without a filter shows empty, or the table's own text without it. Otherwise it says that nothing matches, and offers Clear search when there is a query and Reset view when the view is changed. A saved view without rows, such as Late, offers neither.",
    "actions act on the selected rows from the bar of DataTable. With batch, the ids go to run in parts of that size, one after the other, so the bar can say how far it is. Without it, run gets all ids at once. Cancel aborts the signal and starts no other part, and so does leaving the list. The selection cannot change during a run.",
    "After a run that worked, nothing is selected. When some rows fail, they stay selected, and a notice names each one with the reason that run returned. When run throws, its rows fail with the message of the error, and with allRows every matching row counts as not changed. After a cancel, the rows that were not reached stay selected. When rows are in memory, a row that the app takes away during a run is not selected after it, unless the app puts it back before run returns. A source without subscribe is asked again when a run ends.",
    "With rows, selecting the whole page offers to select every matching row. With source, add selectAllRows to the DataTable when the server can act on them all: allRows is then true until the filters or the query change, and run acts on the filters and the query of the view it gets instead of on the ids.",
    "With grid, a Columns button in the toolbar hides and shows columns, because DataGrid has none of its own, and the source is asked how many rows match with a query of limit 0. There are no actions. In a parent with a height, the grid fills what is left of it.",
  ],
  parts: {
    root: { element: "div" },
    views: { element: "div" },
    saved: { element: "div" },
    changed: { element: "div" },
    toolbar: { element: "div" },
    search: { element: "div" },
    groups: { element: "div" },
    filters: { element: "div" },
    columns: { element: "button" },
    notice: { element: "div" },
    failures: { element: "ul" },
    rows: { element: "div" },
    noMatch: { element: "div" },
    progress: { element: "span" },
  },
  props: {},
  state: {
    view: {
      type: "RecordView",
      holds: "The saved view, the query, the filters and everything else a person arranged",
    },
    selection: { type: "readonly string[]", holds: "The ids of the selected rows" },
  },
  other: {
    label: "Names the list, and the table with the open view added, such as Orders, Late",
    columns:
      "The columns of the table, in order, each with its key, header and how it shows and sorts",
    getRowId: "Returns a row's id, so that the selection and what an action did stay with it",
    rows: "Every row, for a list in memory; pass source instead when a server searches and pages",
    source: "Answers with one page of rows for the search, filters, sorts and group of the view",
    grid: "Whether children draws a DataGrid, which has no actions; default a DataTable",
    loading: "Whether rows are still loading; with rows only, as a source tells it by itself",
    loadFailed: "Whether rows could not load; with rows only",
    outdated:
      "Whether the rows shown may no longer be right, such as during a new load; with rows only",
    onRetry: "Runs when a person asks to load again after rows could not load; with rows only",
    views: "The saved views to choose from, each with an id, a label and what it arranges",
    onViewsChange:
      "Runs with the views after a person saves changes to the open one; adds the Save view button",
    fields: "The columns that people can filter by; adds the filters",
    searchKeys: "The keys of the columns that the search looks in; adds the search field",
    groupings: "The keys of the columns that people can group by; adds the choice of a group",
    empty: "Shown when there are no rows at all, with no search and no filter",
    actions:
      "What people can do with the selected rows, each with the function that does it and returns the rows that failed",
  },
  spoken: {
    "A part of a run is done": {
      says: "recordList.progress",
      priority: "whenever",
      level: "quiet",
    },
    "A run worked": { says: "recordList.actionDone", priority: "next", level: "quiet" },
    "Rows failed in a run": { says: "recordList.actionFailed", priority: "next", level: "quiet" },
    "A run is canceled": { says: "recordList.actionStopped", priority: "next", level: "quiet" },
  },
  markup: {
    html: '<div class="culmen-record-list"><div class="culmen-record-list__views"><div aria-label="Views" class="culmen-toggle-group culmen-record-list__saved" role="group"><button class="culmen-toggle" data-variant="ghost" data-size="sm" type="button" tabindex="0" aria-pressed="true" data-pressed>All</button><button class="culmen-toggle" data-variant="ghost" data-size="sm" type="button" tabindex="-1" aria-pressed="false">To ship</button><button class="culmen-toggle" data-variant="ghost" data-size="sm" type="button" tabindex="-1" aria-pressed="false">Large</button></div></div><div class="culmen-record-list__toolbar"><div class="culmen-field culmen-record-list__search"><label class="culmen-field__label" id="orders-5-label" for="orders-5-control"><span class="culmen-visually-hidden">Search</span></label><div class="culmen-input-group" data-size="sm"><span class="culmen-input-group__addon" data-position="start" id="orders-4-start"><svg viewBox="0 0 24 24" class="culmen-icon" data-size="sm" aria-hidden="true"><g><path d="M3.25 10.25C3.25 14.12 6.38 17.25 10.25 17.25C14.12 17.25 17.25 14.12 17.25 10.25C17.25 6.38 14.12 3.25 10.25 3.25C6.38 3.25 3.25 6.38 3.25 10.25z"></path><path d="M17.75 17.75L20.9 20.9" stroke="var(--culmen-icon-peak,currentColor)"></path></g></svg></span><input placeholder="Search" type="search" id="orders-5-control" aria-labelledby="orders-5-label" class="culmen-input-group__input" aria-describedby="orders-4-start"></div></div><div class="culmen-field culmen-record-list__groups"><label class="culmen-field__label" id="orders-6-label" for="orders-6-control"><span class="culmen-visually-hidden">Groups</span></label><div class="culmen-native-select" data-size="sm" data-choices="No groups&#10;Group by Status&#10;Group by Customer"><select id="orders-6-control" aria-labelledby="orders-6-label" aria-invalid="false" class="culmen-native-select__input"><option value>No groups</option><option value="status">Group by Status</option><option value="customer">Group by Customer</option></select></div></div><div role="group" aria-label="Filters" class="culmen-filter-bar culmen-record-list__filters"><ul class="culmen-filter-bar__list" role="list"><li class="culmen-filter-bar__item"><button class="culmen-button culmen-filter-bar__trigger" data-variant="outline" data-size="sm" aria-haspopup="dialog" aria-expanded="false" data-closed type="button"><svg viewBox="0 0 24 24" class="culmen-icon" data-size="sm" aria-hidden="true"><g><path d="M12 4L12 20M4 12L20 12"></path></g></svg><span class="culmen-filter-bar__text">Status</span></button></li><li class="culmen-filter-bar__item"><button class="culmen-button culmen-filter-bar__trigger" data-variant="outline" data-size="sm" aria-haspopup="dialog" aria-expanded="false" data-closed type="button"><svg viewBox="0 0 24 24" class="culmen-icon" data-size="sm" aria-hidden="true"><g><path d="M12 4L12 20M4 12L20 12"></path></g></svg><span class="culmen-filter-bar__text">Ship by</span></button></li></ul><span class="culmen-filter-bar__count" role="status">3 results</span></div></div><div class="culmen-load-state culmen-record-list__rows" role="region" aria-label="Orders" tabindex="-1" data-view="content"><div class="culmen-load-state__content"><div class="culmen-data-table"><div class="culmen-data-table__scroll" role="group" aria-label="Orders, All" tabindex="0"><table class="culmen-table culmen-data-table__table" data-density="comfortable"><caption class="culmen-table__caption">Orders, All</caption><thead class="culmen-table__head"><tr class="culmen-table__row"><th scope="col" data-nowrap aria-sort="none" class="culmen-table__header"><button class="culmen-data-table__sort" type="button">Order</button></th><th scope="col" aria-sort="none" class="culmen-table__header"><button class="culmen-data-table__sort" type="button">Customer</button></th><th scope="col" data-nowrap aria-sort="none" class="culmen-table__header"><button class="culmen-data-table__sort" type="button">Status</button></th><th scope="col" data-nowrap aria-sort="none" class="culmen-table__header"><button class="culmen-data-table__sort" type="button">Ship by</button></th><th scope="col" aria-sort="none" class="culmen-table__header" data-align="end"><button class="culmen-data-table__sort" type="button">Total</button></th></tr></thead><tbody class="culmen-table__body"><tr class="culmen-table__row"><td data-nowrap class="culmen-table__cell">SO-4120</td><td class="culmen-table__cell">Mona Castillo</td><td data-nowrap class="culmen-table__cell">To pack</td><td data-nowrap class="culmen-table__cell">2026-09-24</td><td class="culmen-table__cell" data-align="end">20</td></tr><tr class="culmen-table__row"><td data-nowrap class="culmen-table__cell">SO-4119</td><td class="culmen-table__cell">Ken Adams</td><td data-nowrap class="culmen-table__cell">Packed</td><td data-nowrap class="culmen-table__cell">2026-09-24</td><td class="culmen-table__cell" data-align="end">57</td></tr><tr class="culmen-table__row"><td data-nowrap class="culmen-table__cell">SO-4118</td><td class="culmen-table__cell">Silas Reed</td><td data-nowrap class="culmen-table__cell">To pack</td><td data-nowrap class="culmen-table__cell">2026-09-24</td><td class="culmen-table__cell" data-align="end">94</td></tr></tbody></table></div><div class="culmen-data-table__footer"><nav aria-label="Pagination" class="culmen-pagination" role="navigation"><ul class="culmen-pagination__list" role="list"><li class="culmen-pagination__item" role="listitem"><button type="button" aria-disabled="true" data-disabled class="culmen-pagination__step" data-step="previous">Previous</button></li><li class="culmen-pagination__item" role="listitem"><button type="button" aria-current="page" data-current aria-label="Page 1" class="culmen-pagination__link">1</button></li><li class="culmen-pagination__item" role="listitem"><button type="button" aria-disabled="true" data-disabled class="culmen-pagination__step" data-step="next">Next</button></li></ul></nav></div><div class="culmen-data-table__status" aria-live="polite"></div></div></div></div></div>',
    slots: {},
    attributes: {},
  },
  dataAttributes: [],
  cssVars: [
    "--culmen-record-list-gap",
    "--culmen-record-list-grid-size",
    "--culmen-record-list-failures-size",
  ],
  keyboard: {
    Tab: "reach the saved views, the search field, the groups, the filters, then the table",
    "ArrowLeft, ArrowRight": "move between the saved views",
  },
  a11y: { role: "none", wcag: ["1.3.1", "2.1.1", "2.4.3", "3.2.2", "4.1.2", "4.1.3"] },
  searchWords: ["list of records", "list view"],
  useWhen: [
    "A page of records, such as orders, people or tickets, that people search, filter and act on",
    "The same arrangement must be kept in the address, saved under a name or changed by an agent",
  ],
  doNotUseWhen: [
    "A short table without search, filters or views: use DataTable",
    "Records as cards in columns that people drag between: use Board",
    "Files or folders in levels: use Tree",
  ],
});
