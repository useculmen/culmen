import { describeSavedViews } from "@culmen/conformance/saved-views";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { A2uiSurface, a2uiCatalogs } from "../a2ui-surface/a2ui-surface.tsx";
import { culmenCatalog, culmenCatalogs } from "./a2ui-catalog.tsx";

const catalogs = { ...a2uiCatalogs, ...culmenCatalogs };

describeSavedViews((props, container) => {
  const dispose = render(() => <A2uiSurface {...props} catalogs={catalogs} />, container);
  flush();
  return dispose;
}, culmenCatalog);
