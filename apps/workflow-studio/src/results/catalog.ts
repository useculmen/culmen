import "@culmen/css/a2ui-surface.css";
import "@culmen/css/chart.css";
import "@culmen/css/markdown.css";
import "@culmen/css/select.css";
import "@culmen/css/stack.css";
import "@culmen/css/stat.css";
import "@culmen/css/table.css";
import { culmenCatalogId } from "@culmen/core/adapters/a2ui-catalog";
import { culmenCatalog } from "@culmen/solid/a2ui-catalog";

const names = ["Chart", "Markdown", "Select", "Stack", "Stat", "Table"];

export const catalog = {
  ...culmenCatalog,
  components: Object.fromEntries(
    Object.entries(culmenCatalog.components).filter(([name]) => names.includes(name)),
  ),
};

export const catalogs = { [culmenCatalogId]: catalog };
