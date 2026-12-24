export const metrics = [
  { value: "revenue", total: 48250, change: 12.4, tone: "positive", money: true },
  { value: "orders", total: 1284, change: -2.3, tone: "negative", money: false },
  { value: "refunds", total: 37, change: -8.6, tone: "positive", money: false },
] as const;

export type Metric = (typeof metrics)[number]["value"];

export const ranges = [
  { value: "7d", points: 7, scale: 0.25 },
  { value: "30d", points: 10, scale: 1 },
  { value: "90d", points: 12, scale: 3 },
] as const;

export type Range = (typeof ranges)[number]["value"];

export const shape = [0.62, 0.7, 0.66, 0.81, 0.77, 0.9, 0.86, 1, 0.94, 1.08, 1.02, 1.15];

export const channels = [
  { value: "online", share: 0.58 },
  { value: "stores", share: 0.27 },
  { value: "partners", share: 0.15 },
] as const;

export const products = [
  { name: "Trail pack 30 L", orders: 312, revenue: 14040, trend: "up" },
  { name: "Ridge tent, two person", orders: 141, revenue: 12690, trend: "up" },
  { name: "Summit stove", orders: 268, revenue: 9380, trend: "down" },
  { name: "Canyon bottle 1 L", orders: 407, revenue: 6105, trend: "up" },
] as const;

export interface Place {
  metric: Metric;
  range: Range;
}

export const home: Place = { metric: "revenue", range: "30d" };

export const english = {
  title: "Store overview",
  subtitle: "Sales across every channel.",
  timeRange: "Time range",
  refresh: "Refresh",
  commands: "Commands",
  shortcuts: "Keyboard shortcuts",
  shortcutsNote: "They pause while you type in a field.",
  done: "Done",
  failedTitle: "The figures did not load",
  failedBody: "The server did not answer. Nothing was changed.",
  retry: "Try again",
  loading: "Loading the figures",
  emptyTitle: "No sales yet",
  emptyBody: "Figures show up here after your first order comes in.",
  addProduct: "Add a product",
  last: (range: string) => `Last ${range}`,
  up: (share: string) => `Up ${share} from the period before`,
  down: (share: string) => `Down ${share} from the period before`,
  trend: "Trend",
  metric: "Metric",
  chartLabel: (metric: string, range: string) => `${metric} over the last ${range}`,
  period: "Period",
  topProducts: "Top products",
  byRevenue: (range: string) => `By revenue, last ${range}`,
  byChannel: "Revenue by channel",
  channels: { online: "Online", stores: "Stores", partners: "Partners" },
  product: "Product",
  rising: "Rising",
  falling: "Falling",
  upToDate: (metric: string, range: string) => `${metric} for the last ${range} is up to date`,
  actions: "Actions",
  refreshFigures: "Refresh the figures",
  showShortcuts: "Show keyboard shortcuts",
  show: { revenue: "Show revenue", orders: "Show orders", refunds: "Show refunds" },
  metrics: { revenue: "Revenue", orders: "Orders", refunds: "Refunds" },
  ranges: { "7d": "7 days", "30d": "30 days", "90d": "90 days" },
};

export type Copy = typeof english;

export const german: Copy = {
  title: "Shop-Übersicht",
  subtitle: "Verkäufe über alle Kanäle.",
  timeRange: "Zeitraum",
  refresh: "Aktualisieren",
  commands: "Befehle",
  shortcuts: "Tastenkürzel",
  shortcutsNote: "Sie pausieren, während Sie in ein Feld schreiben.",
  done: "Fertig",
  failedTitle: "Die Kennzahlen wurden nicht geladen",
  failedBody: "Der Server hat nicht geantwortet. Es wurde nichts geändert.",
  retry: "Erneut versuchen",
  loading: "Kennzahlen werden geladen",
  emptyTitle: "Noch keine Verkäufe",
  emptyBody: "Die Kennzahlen erscheinen hier nach Ihrer ersten Bestellung.",
  addProduct: "Produkt hinzufügen",
  last: (range) => `Letzte ${range}`,
  up: (share) => `${share} mehr als im Zeitraum davor`,
  down: (share) => `${share} weniger als im Zeitraum davor`,
  trend: "Verlauf",
  metric: "Kennzahl",
  chartLabel: (metric, range) => `${metric} in den letzten ${range}n`,
  period: "Abschnitt",
  topProducts: "Meistverkaufte Produkte",
  byRevenue: (range) => `Nach Umsatz, letzte ${range}`,
  byChannel: "Umsatz nach Kanal",
  channels: { online: "Online", stores: "Filialen", partners: "Partner" },
  product: "Produkt",
  rising: "Steigend",
  falling: "Fallend",
  upToDate: (metric, range) => `${metric} für die letzten ${range} ist aktuell`,
  actions: "Aktionen",
  refreshFigures: "Kennzahlen aktualisieren",
  showShortcuts: "Tastenkürzel anzeigen",
  show: {
    revenue: "Umsatz anzeigen",
    orders: "Bestellungen anzeigen",
    refunds: "Erstattungen anzeigen",
  },
  metrics: { revenue: "Umsatz", orders: "Bestellungen", refunds: "Erstattungen" },
  ranges: { "7d": "7 Tage", "30d": "30 Tage", "90d": "90 Tage" },
};

export const germanParts = {
  "chart.showData": "Daten anzeigen",
  "commandPalette.label": "Befehlspalette",
  "commandPalette.placeholder": "Befehle suchen",
  "commandPalette.empty": "Keine Ergebnisse",
  "appShell.skip": "Zum Inhalt springen",
};

export type Load = "ready" | "loading" | "failed";
