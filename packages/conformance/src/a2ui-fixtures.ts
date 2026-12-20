import type { A2uiSurface } from "@culmen/core/adapters/a2ui";

export const a2uiSurfaceFixture: A2uiSurface = {
  id: "booking",
  catalogId: "https://a2ui.org/specification/v0_9/basic_catalog.json",
  sendDataModel: false,
  data: { name: "Ada", updates: true },
  components: Object.fromEntries(
    [
      { id: "root", component: "Card", child: "body" },
      { id: "body", component: "Column", children: ["title", "name", "updates", "actions"] },
      { id: "title", component: "Text", text: "Book a table", variant: "h3" },
      { id: "name", component: "TextField", label: "Name", value: { path: "/name" } },
      {
        id: "updates",
        component: "CheckBox",
        label: "Send me updates",
        value: { path: "/updates" },
      },
      { id: "actions", component: "Row", justify: "end", children: ["submit"] },
      {
        id: "submit",
        component: "Button",
        variant: "primary",
        child: "submitLabel",
        action: { event: { name: "book", context: { name: { path: "/name" } } } },
      },
      { id: "submitLabel", component: "Text", text: "Book" },
    ].map((component) => [component.id, component]),
  ),
};

export const a2uiControlsFixture: A2uiSurface = {
  id: "preferences",
  catalogId: a2uiSurfaceFixture.catalogId,
  sendDataModel: false,
  data: { seating: ["window"], party: 4, extras: ["wine"], date: "2026-12-24" },
  components: Object.fromEntries(
    [
      {
        id: "root",
        component: "Tabs",
        accessibility: { label: "Preferences" },
        tabs: [
          { title: "Table", child: "table" },
          { title: "Extras", child: "extras" },
        ],
      },
      { id: "table", component: "Column", children: ["seating", "party", "date"] },
      {
        id: "seating",
        component: "ChoicePicker",
        label: "Seating",
        value: { path: "/seating" },
        options: [
          { label: "Window", value: "window" },
          { label: "Bar", value: "bar" },
        ],
      },
      {
        id: "party",
        component: "Slider",
        label: "Guests",
        min: 1,
        max: 8,
        value: { path: "/party" },
      },
      {
        id: "date",
        component: "DateTimeInput",
        label: "Date",
        enableDate: true,
        value: { path: "/date" },
      },
      {
        id: "extras",
        component: "ChoicePicker",
        label: "Extras",
        variant: "multipleSelection",
        value: { path: "/extras" },
        options: [
          { label: "Wine pairing", value: "wine" },
          { label: "Dessert", value: "dessert" },
        ],
      },
    ].map((component) => [component.id, component]),
  ),
};
