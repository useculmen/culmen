import { describeSavedViews } from "@culmen/conformance/saved-views";
import { A2uiSurface, a2uiCatalogs } from "../a2ui-surface/index.ts";
import { mount } from "../story-support/mount.tsx";
import { culmenCatalog, culmenCatalogs } from "./index.ts";

const catalogs = { ...a2uiCatalogs, ...culmenCatalogs };

describeSavedViews(
  (props, container) => mount(<A2uiSurface {...props} catalogs={catalogs} />, container),
  culmenCatalog,
);
