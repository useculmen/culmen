import { a2uiBasicCatalogId, type A2uiSurface, type A2uiValue } from "@culmen/core/adapters/a2ui";
import { culmenCatalogId } from "@culmen/core/adapters/a2ui-catalog";
import type { A2uiComponent } from "@culmen/core/adapters/a2ui-messages";

export const a2uiSurfaceFixture: A2uiSurface = {
  id: "booking",
  catalogId: a2uiBasicCatalogId,
  sendDataModel: false,
  data: { name: "Ada", updates: true },
  components: Object.fromEntries(
    [
      { id: "root", component: "Card", child: "body" },
      { id: "body", component: "Column", children: ["title", "name", "updates", "actions"] },
      { id: "title", component: "Text", text: "### Book a table" },
      { id: "name", component: "TextField", label: "Name", value: { "@path": "/name" } },
      {
        id: "updates",
        component: "CheckBox",
        label: "Send me updates",
        value: { "@path": "/updates" },
      },
      { id: "actions", component: "Row", justify: "end", children: ["submit"] },
      {
        id: "submit",
        component: "Button",
        variant: "primary",
        child: "submitLabel",
        action: { event: { name: "book", context: { name: { "@path": "/name" } } } },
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
        "@accessibility": { label: "Preferences" },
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
        value: { "@path": "/seating" },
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
        value: { "@path": "/party" },
      },
      {
        id: "date",
        component: "DateTimeInput",
        label: "Date",
        enableDate: true,
        value: { "@path": "/date" },
      },
      {
        id: "extras",
        component: "ChoicePicker",
        label: "Extras",
        variant: "multipleSelection",
        value: { "@path": "/extras" },
        options: [
          { label: "Wine pairing", value: "wine" },
          { label: "Dessert", value: "dessert" },
        ],
      },
    ].map((component) => [component.id, component]),
  ),
};

export const a2uiTimesFixture: A2uiSurface = {
  id: "times",
  catalogId: a2uiBasicCatalogId,
  sendDataModel: false,
  data: {
    times: [
      { time: "18:00", note: "Window table" },
      { time: "19:30", note: "Bar seating" },
    ],
  },
  components: {
    root: { id: "root", component: "Column", children: ["heading", "list"] },
    heading: { id: "heading", component: "Text", text: "#### Open times" },
    list: { id: "list", component: "List", children: { componentId: "slot", path: "/times" } },
    slot: { id: "slot", component: "Row", justify: "spaceBetween", children: ["time", "note"] },
    time: { id: "time", component: "Text", text: { "@path": "time" } },
    note: { id: "note", component: "Text", text: { "@path": "note" }, variant: "caption" },
  },
};

const culmen = { "@catalogId": culmenCatalogId };

export const a2uiDeliveryFixture: A2uiSurface = {
  id: "delivery",
  catalogId: a2uiBasicCatalogId,
  sendDataModel: false,
  data: { country: "in", boxes: 2, gift: true },
  components: {
    root: { id: "root", component: "Column", children: ["country", "boxes", "gift"] },
    country: {
      ...culmen,
      id: "country",
      component: "Select",
      label: "Country",
      items: [
        { value: "in", label: "India" },
        { value: "jp", label: "Japan" },
      ],
      value: { "@path": "/country" },
    },
    boxes: {
      ...culmen,
      id: "boxes",
      component: "NumberField",
      label: "Boxes",
      min: 1,
      value: { "@path": "/boxes" },
    },
    gift: {
      ...culmen,
      id: "gift",
      component: "Switch",
      children: "Wrap as a gift",
      checked: { "@path": "/gift" },
    },
  },
};

const surface = (
  id: string,
  components: readonly A2uiComponent[],
  data: A2uiValue = {},
  catalogId = a2uiBasicCatalogId,
): A2uiSurface => ({
  id,
  catalogId,
  sendDataModel: false,
  data,
  components: Object.fromEntries(components.map((component) => [component.id, component])),
});

const filled = (path: string) => ({ "@call": "required", args: { value: { "@path": path } } });

const format = (value: string) => ({ "@call": "formatString", args: { value } });

export const a2uiFixtures: readonly A2uiSurface[] = [
  a2uiSurfaceFixture,
  a2uiControlsFixture,
  a2uiTimesFixture,
  a2uiDeliveryFixture,
  surface("menu", [
    { id: "root", component: "Column", children: ["tabs", "modal"] },
    {
      id: "tabs",
      component: "Tabs",
      "@accessibility": { label: "Menu" },
      tabs: [
        { title: "Lunch", child: "lunch" },
        { title: "Dinner", child: "dinner" },
      ],
    },
    { id: "lunch", component: "Text", text: "Soup" },
    { id: "dinner", component: "Text", text: "Stew" },
    { id: "modal", component: "Modal", trigger: "open", content: "dinner" },
    { id: "open", component: "Button", child: "openLabel" },
    { id: "openLabel", component: "Text", text: "Details" },
  ]),
  surface(
    "sign-up",
    [
      { id: "root", component: "Column", children: ["name", "terms", "days", "submit", "help"] },
      {
        id: "name",
        component: "TextField",
        label: "Name",
        value: { "@path": "/person/name" },
        "@checks": [
          { condition: filled("/person/name"), message: "Enter a name" },
          {
            condition: { "@call": "length", args: { value: { "@path": "/person/name" }, max: 20 } },
            message: "Use a shorter name",
          },
        ],
      },
      {
        id: "terms",
        component: "CheckBox",
        label: "Terms",
        value: { "@path": "/terms" },
        "@accessibility": { description: "The house rules" },
        "@checks": [{ condition: { "@path": "/terms" }, message: "Accept the terms" }],
      },
      {
        id: "days",
        component: "ChoicePicker",
        label: "Days",
        variant: "multipleSelection",
        value: { "@path": "/days" },
        options: [
          { label: "Monday", value: "mon" },
          { label: "Tuesday", value: "tue" },
        ],
      },
      {
        id: "submit",
        component: "Button",
        variant: "primary",
        child: "submitLabel",
        action: {
          event: {
            name: "sign_up",
            context: { person: { "@path": "/person" }, days: { "@path": "/days" } },
          },
        },
        "@checks": [{ condition: filled("/person/name"), message: "Enter a name" }],
      },
      { id: "submitLabel", component: "Text", text: format("Sign up ${/person/name}") },
      {
        id: "help",
        component: "Button",
        variant: "borderless",
        child: "helpLabel",
        action: {
          functionCall: { "@call": "openUrl", args: { url: "https://example.com/help" } },
        },
      },
      { id: "helpLabel", component: "Text", text: "Help" },
    ],
    { person: { name: "Ada" }, terms: true },
  ),
  surface(
    "order",
    [
      { id: "root", component: "Column", children: ["title", "phrase", "items", "facts", "close"] },
      { id: "title", component: "Text", text: format("## Order *${/number}*") },
      { id: "phrase", component: "Text", text: "Ready **today**, `A7` & more", variant: "caption" },
      { id: "items", component: "List", children: { componentId: "item", path: "/items" } },
      { id: "item", component: "Row", align: "center", children: ["place", "count", "extras"] },
      {
        id: "place",
        component: "Text",
        weight: 2,
        text: format("${@index(offset:1)}. ${name}, ${formatCurrency(value:price,currency:'EUR')}"),
      },
      {
        id: "count",
        component: "TextField",
        label: "Count",
        variant: "number",
        value: { "@path": "count" },
        "@checks": [{ condition: filled("count"), message: "Enter a count" }],
      },
      { id: "extras", component: "Column", children: { componentId: "extra", path: "extras" } },
      { id: "extra", component: "CheckBox", label: { "@path": "name" }, value: { "@path": "on" } },
      { id: "facts", component: "Text", text: "- Soup\n- Stew" },
      {
        id: "close",
        component: "Button",
        child: "x",
        "@accessibility": { label: "Close", description: "Closes the order", live: "polite" },
        action: { event: { name: "close" } },
      },
      { id: "x", component: "Text", text: "{x}" },
    ],
    {
      number: 7,
      items: [
        { name: "Soup", price: 4.5, count: "1", extras: [{ name: "Bread", on: true }] },
        { name: "Stew", price: 9, count: "2", extras: [] },
      ],
    },
  ),
  surface(
    "room",
    [
      { id: "root", component: "Column", children: ["bar", "photo", "clip", "note", "size", "at"] },
      { id: "bar", component: "Row", justify: "spaceBetween", children: ["send", "logo", "line"] },
      { id: "send", component: "Icon", name: "send" },
      {
        id: "logo",
        component: "Icon",
        name: { svgPath: "M4 4h16" },
        "@accessibility": { label: "Logo" },
      },
      { id: "line", component: "Divider", axis: "vertical" },
      {
        id: "photo",
        component: "Image",
        url: { "@path": "/photo" },
        description: "The dining room",
        fit: "cover",
      },
      { id: "clip", component: "Video", url: "https://video.example.com/tour.mp4" },
      {
        id: "note",
        component: "TextField",
        label: "Note",
        variant: "longText",
        placeholder: "Any wish",
      },
      { id: "size", component: "Slider", label: "Size", min: 10, max: 20, steps: 5, value: 12 },
      {
        id: "at",
        component: "DateTimeInput",
        label: "Arrival",
        enableDate: true,
        enableTime: true,
        value: { "@path": "/at" },
      },
    ],
    { photo: "https://cdn.example.com/room.png", at: "2026-10-14T09:30" },
  ),
  surface(
    "trip",
    [
      {
        id: "root",
        component: "Tabs",
        label: "Trip",
        items: [
          { value: "a", label: { "@path": "/name" }, content: ["seat", "stops"] },
          { value: "b", label: "Rules", content: ["rules"] },
        ],
      },
      { id: "seat", component: "TextField", label: "Seat", value: { "@path": "/seat" } },
      { id: "stops", component: "Stack", children: { componentId: "stop", path: "/stops" } },
      {
        id: "stop",
        component: "Item",
        title: { "@path": "city" },
        description: { "@path": "note" },
        actions: ["leave"],
      },
      {
        id: "leave",
        component: "Button",
        children: "Leave out",
        size: "sm",
        action: { event: { name: "leave_out", context: { city: { "@path": "city" } } } },
      },
      { id: "rules", component: "Markdown", children: "Bring a **passport**.\n\n- No pets" },
    ],
    {
      name: "Out",
      seat: "12A",
      stops: [{ city: "Pune", note: "One night" }, { city: "Goa" }],
    },
    culmenCatalogId,
  ),
  surface(
    '1 "button" */}',
    [
      { id: "root", component: "Column", children: ['a"b\n`${1}`', "class", "rows", "go", "stop"] },
      { id: 'a"b\n`${1}`', component: "Text", text: '</span>{alert(1)} "&amp;" `${1}` \\' },
      {
        id: "class",
        component: "TextField",
        label: 'Say "hi" & \\n {x}',
        value: { "@path": "/__proto__/a-b" },
        "@checks": [{ condition: filled("/__proto__/a-b"), message: '"}); alert(1); //' }],
      },
      { id: "rows", component: "List", children: { componentId: "row", path: "/class/props" } },
      {
        id: "row",
        component: "TextField",
        label: format("`${name}` \\n ${@index()}"),
        value: { "@path": "it's" },
      },
      {
        id: "go",
        component: "Button",
        child: "label",
        action: { event: { name: "data-change", context: { "a b": { "@path": "/class" } } } },
      },
      {
        id: "stop",
        component: "Button",
        child: "label",
        action: { event: { name: "data_change", context: { __proto__x: "`${1}`" } } },
      },
      { id: "label", component: "Text", text: "{'Go'}" },
    ],
    {
      class: {
        props: [
          { name: "*/", "it's": "\u2028\u202e" },
          { name: "", "it's": 4 },
        ],
      },
      ...(JSON.parse('{"__proto__":{"a-b":"`"}}') as object),
    },
  ),
  surface(
    "parcel",
    [
      {
        id: "root",
        component: "Column",
        children: ["place", "delay"],
        "@accessibility": { live: "polite" },
      },
      { id: "place", component: "Text", text: { "@path": "/place" } },
      {
        id: "delay",
        component: "Text",
        text: { "@path": "/delay" },
        "@accessibility": { live: "assertive" },
      },
    ],
    { place: "In Pune", delay: "On time" },
  ),
  surface("waiting", [
    { id: "root", component: "Column", children: ["guests", "name"] },
    { id: "guests", component: "List", children: { componentId: "guest", path: "/guests" } },
    { id: "guest", component: "TextField", label: "Guest", value: { "@path": "name" } },
    { id: "name", component: "Text", text: { "@path": "/host/name" } },
  ]),
  surface("consent", [
    {
      id: "root",
      component: "Column",
      children: ["accept", "gift", "pay", "save", "remove", "next"],
    },
    { id: "accept", component: "CheckBox", label: "Accept", value: { "@path": "/accept" } },
    { ...culmen, id: "gift", component: "Switch", children: "Gift", checked: { "@path": "/gift" } },
    {
      id: "pay",
      component: "Button",
      child: "label",
      action: { event: { name: "go" } },
      "@checks": [{ condition: filled("/accept"), message: "Accept first" }],
    },
    { id: "save", component: "Button", child: "label", action: { event: { name: "保存" } } },
    { id: "remove", component: "Button", child: "label", action: { event: { name: "削除" } } },
    {
      id: "next",
      component: "Button",
      child: "label",
      action: { event: { name: "go", context: { step: 2 } } },
      "@checks": [{ condition: filled("/gift"), message: "Choose first" }],
    },
    { id: "label", component: "Text", text: "Go" },
  ]),
  surface(
    "gaps",
    [
      {
        id: "root",
        component: "Column",
        children: [
          "name",
          "one",
          "several",
          "picks",
          "level",
          "gift",
          "range",
          "plans",
          "Cards",
          "late",
        ],
      },
      {
        id: "name",
        component: "TextField",
        label: { "@call": "labelFor" },
        value: { "@path": "/user/name" },
      },
      ...["one", "several"].map((id) => ({
        id,
        component: "ChoicePicker",
        label: "Where",
        ...(id === "several" && { variant: "multipleSelection" }),
        value: { "@path": id === "one" ? "/place" : "/words" },
        options: [{ label: "In", value: "in" }],
      })),
      {
        ...culmen,
        id: "picks",
        component: "CheckboxGroup",
        label: "Picks",
        items: [{ value: "a", label: "Window" }],
        value: { "@path": "/picks" },
      },
      { id: "level", component: "Slider", label: "Level", min: 1, value: { "@path": "/level" } },
      {
        ...culmen,
        id: "gift",
        component: "Switch",
        children: "Gift",
        checked: { "@path": "/gift" },
      },
      {
        ...culmen,
        id: "range",
        component: "RangeSlider",
        label: "Price",
        value: { "@path": "/range" },
      },
      { id: "plans", component: "List", children: { componentId: "stops", path: "/plans" } },
      { id: "stops", component: "Column", children: { componentId: "stop", path: "stops" } },
      { id: "stop", component: "Text", text: { "@path": "city" } },
      { id: "Cards", component: "List", children: { componentId: "card", path: "/Cards" } },
      { id: "card", component: "Card", child: "stop" },
      { id: "late", component: "TextField", label: "Late", value: { "@path": "/none/0/name" } },
    ],
    {
      user: null,
      place: null,
      picks: null,
      level: null,
      gift: null,
      range: null,
      words: "dine in",
      plans: [{ stops: [{ city: "Pune" }] }, { stops: null }],
      Cards: [{ city: "Goa" }],
      none: [],
    },
  ),
  surface(
    "shared",
    [
      { id: "root", component: "Column", children: ["text", "size", "gift", "range", "look"] },
      { id: "text", component: "TextField", label: "Text", value: { "@path": "/value" } },
      { id: "size", component: "Slider", label: "Size", value: { "@path": "/value" } },
      {
        ...culmen,
        id: "gift",
        component: "Switch",
        children: "Gift",
        checked: { "@path": "/value" },
      },
      {
        ...culmen,
        id: "range",
        component: "RangeSlider",
        label: "Price",
        value: { "@path": "/range" },
      },
      { id: "look", component: "Slider", label: "Low", value: { "@path": "/range" } },
    ],
    { value: "4", range: [1, 2] },
  ),
  surface(
    "gallery",
    [
      { id: "root", component: "Column", children: ["photos", "empty", "marks"] },
      { id: "photos", component: "List", children: { componentId: "photo", path: "/photos" } },
      { id: "photo", component: "Image", url: { "@path": "url" }, description: "A room" },
      { id: "empty", component: "List", children: { componentId: "map", path: "/photos" } },
      { id: "map", component: "Map" },
      { id: "marks", component: "Text", text: "\uE0005\uE001" },
    ],
    {
      photos: [{ url: "https://cdn.example.com/a.png" }, { url: "https://example.com/b.png" }],
    },
  ),
  surface(
    "address",
    [
      { id: "root", component: "Column", children: ["street", "city", "seat", "table", "order"] },
      {
        id: "street",
        component: "TextField",
        label: "Street",
        value: { "@path": "/address/street" },
      },
      { id: "city", component: "TextField", label: "City", value: { "@path": "/home/town/city" } },
      {
        ...culmen,
        id: "seat",
        component: "Combobox",
        label: "Seat",
        items: { "@path": "/seats" },
        value: { "@path": "/seat" },
      },
      {
        ...culmen,
        id: "table",
        component: "Select",
        label: "Table",
        items: { "@path": "/tables" },
        value: { "@path": "/table" },
      },
      {
        id: "order",
        component: "Button",
        child: "label",
        action: { event: { name: "order", context: { address: { "@path": "/address" } } } },
        "@checks": [{ condition: filled("/address"), message: "Enter an address" }],
      },
      { id: "label", component: "Text", text: "Order" },
    ],
    {
      home: null,
      seats: [],
      tables: [{ value: "a", label: "Window", keywords: ["view"] }],
    },
  ),
  surface("dialogs", [
    { id: "root", component: "Modal", trigger: "open", content: "inner" },
    { id: "inner", component: "Modal", trigger: "more", content: "end" },
    { id: "open", component: "Button", child: "openLabel" },
    { id: "openLabel", component: "Text", text: "Open" },
    { id: "more", component: "Button", child: "moreLabel" },
    { id: "moreLabel", component: "Text", text: "More" },
    { id: "end", component: "Text", text: "The end" },
  ]),
];

const sampleField = { label: "Seat", value: { "@path": "/value" } };
const choices = { ...sampleField, items: [{ value: "a", label: "Window" }] };
const sampleText = { children: "Seat" };
const group = { children: ["seat"] };
export const sampleColumns = [
  { key: "seat", header: "Seat" },
  { key: "free", header: "Free" },
];
const rows = [{ seat: "12A", free: true }, { seat: "4C" }];
export const culmenSamples: Readonly<Record<string, Record<string, unknown>>> = {
  Button: sampleText,
  IconButton: { icon: "close", "@accessibility": { label: "Seat" } },
  Toggle: sampleText,
  ToggleGroup: { ...group, "@accessibility": { label: "Seats" } },
  Checkbox: sampleText,
  Switch: sampleText,
  Autocomplete: choices,
  Combobox: choices,
  Listbox: choices,
  NativeSelect: choices,
  InlineEdit: sampleField,
  RadioGroup: choices,
  CheckboxGroup: { ...choices, value: { "@path": "/values" } },
  SegmentedControl: choices,
  Rating: { ...sampleField, value: { "@path": "/count" } },
  TagsInput: { ...sampleField, value: { "@path": "/values" } },
  ColorPicker: sampleField,
  Select: choices,
  Markdown: sampleText,
  Text: sampleText,
  Badge: sampleText,
  Heading: { ...sampleText, level: 3 },
  Link: { ...sampleText, href: "https://a.example/" },
  ButtonLink: { ...sampleText, href: "https://a.example/" },
  Stack: group,
  Grid: group,
  Card: { title: "Seat", footer: "seat" },
  Alert: { title: "Seat" },
  Avatar: { name: "Seat" },
  AvatarGroup: { "aria-label": "Trip", people: [{ name: "Seat" }] },
  LinkPreview: { href: "https://example.com/guide", title: "Seat" },
  AudioClip: {
    "aria-label": "Trip",
    src: "https://example.com/seat.mp3",
    duration: 4,
    transcript: "Seat",
  },
  Message: { author: "Seat" },
  Conversation: { "aria-label": "Trip", children: ["seat"] },
  Attachments: { attachments: [{ id: "a", name: "Seat", size: 1, type: "image/png" }] },
  TypingIndicator: { names: ["Seat"] },
  MediaViewer: {
    "aria-label": "Trip",
    items: [{ id: "a", src: "https://example.com/seat.webp", alt: "Seat" }],
  },
  FlowWalkthrough: { "aria-label": "Trip", steps: [{ id: "a", title: "Seat" }] },
  Highlight: { text: "Seat 12A", query: "seat" },
  Timeline: { events: [{ id: "a", title: "Seat", time: "2026-10-14T09:00:00Z" }] },
  Checklist: {
    title: "Seat",
    tasks: [{ id: "a", label: "Seat", status: "pending" }],
  },
  Accordion: { items: [{ value: "a", label: "Seat", content: ["seat"] }] },
  DescriptionList: { items: [{ term: "Seat", details: "12A" }] },
  Empty: { title: "None", media: "seat" },
  Item: { title: "Row 12", actions: ["seat"] },
  Meter: { label: "Seat", value: 3, max: 9 },
  Progress: { label: "Seat" },
  Stepper: { steps: [{ label: "Seat" }], current: 0 },
  Stat: { label: "Seat", value: "12A" },
  QrCode: { label: "Seat", value: "https://example.com/seat" },
  Sparkline: { label: "Seat", values: [1, 3, 2] },
  Chart: {
    "@accessibility": { label: "Seats" },
    data: [{ month: "May", seats: 3 }, { month: "June" }],
    x: "month",
    series: [{ key: "seats", label: "Seat" }],
  },
  Treemap: {
    "@accessibility": { label: "Seats" },
    data: [{ row: "Seat", seats: 3 }, { row: "Row" }],
    x: "row",
    value: "seats",
  },
  Sankey: {
    "@accessibility": { label: "Seats" },
    data: [{ from: "Seat", to: "Row", seats: 3 }],
    source: "from",
    target: "to",
    value: "seats",
  },
  Time: { value: "2026-10-14" },
  CopyButton: { value: "sk-4f9a", children: "Seat" },
  Table: { caption: "Seats", columns: sampleColumns, rows },
  Funnel: { "@accessibility": { label: "Seats" }, steps: [{ label: "Seat", value: 3 }] },
  Heatmap: {
    caption: "Seats",
    data: [{ row: "Seat", deck: "Upper", taken: 3 }],
    x: "deck",
    y: "row",
    value: "taken",
  },
  DataTable: { caption: "Seats", columns: sampleColumns, data: rows },
  Tabs: { label: "Seats", items: [{ value: "a", label: "Seat", content: ["seat"] }] },
  RequestInbox: { items: [{ id: "a", kind: "question", title: "Seat" }] },
  RunTimeline: {
    items: [
      {
        id: "a",
        title: "Seat",
        status: "done",
        start: 0,
        spans: [{ status: "running", start: 0, end: 1000 }],
      },
    ],
  },
  OrgChart: {
    people: [
      { id: "a", name: "Trip" },
      { id: "b", name: "Seat", title: "Flight", managerId: "a" },
    ],
  },
  RunTree: {
    items: [
      {
        id: "a",
        title: "Trip",
        status: "waiting",
        children: [
          {
            id: "b",
            title: "Flight",
            status: "running",
            children: [{ id: "c", title: "Seat", status: "done" }],
          },
        ],
      },
    ],
  },
  UsageBudget: { label: "Seat", used: 2, limit: 5 },
  DiffView: { patch: "@@ -1 +1 @@\n-Sofa\n+Seat" },
  CodeBlock: { code: "Seat" },
  TerminalOutput: { output: "Seat" },
  LogViewer: { "aria-label": "Seat", lines: [{ id: "a", text: "Seat" }] },
  ArtifactPanel: {
    items: [{ id: "a", title: "Trip", kind: "document", versions: [{ version: 1 }] }],
    children: "seat",
  },
};

const values: Readonly<Record<string, A2uiValue>> = {
  NumberField: 1,
  Slider: 3,
  RangeSlider: [2, 5],
  DatePicker: "2026-10-14",
  DateRangePicker: ["2026-10-14", "2026-10-16"],
  PeriodPicker: "2026-12",
  RepeatField: "FREQ=WEEKLY",
  TimeField: "09:30",
  DateTimeField: "2026-10-14T09:30:00.000Z",
  ColorPicker: "#336699",
};

const seat = { id: "seat", component: "Text", children: "Seat" };

export const culmenFixture = (name: string): A2uiSurface =>
  surface(
    name,
    [{ id: "root", component: name, ...(culmenSamples[name] ?? sampleField) }, seat],
    {},
    culmenCatalogId,
  );

export const boundCulmenFixture = (name: string, slots: readonly string[]): A2uiSurface => {
  const data: Record<string, A2uiValue> = { value: values[name] ?? "a", values: ["a"], count: 3 };
  const bound = Object.entries(culmenSamples[name] ?? sampleField).map(([prop, value]) => {
    if (slots.some((slot) => slot.startsWith(prop))) return [prop, value] as const;
    if (typeof value === "object" && !Array.isArray(value)) return [prop, value] as const;
    data[prop] = value as A2uiValue;
    return [prop, { "@path": `/${prop}` }] as const;
  });
  return surface(
    `bound-${name}`,
    [{ id: "root", component: name, ...Object.fromEntries(bound) }, seat],
    data,
    culmenCatalogId,
  );
};
