import "@culmen/css/a2ui-surface.css";
import { applyA2uiMessage, type A2uiSurfaces } from "@culmen/core/adapters/a2ui";
import { culmenCatalogId } from "@culmen/core/adapters/a2ui-catalog";
import { createSignal } from "solid-js";
import { culmenCatalogs } from "../a2ui-catalog/a2ui-catalog.tsx";
import { A2uiSurface } from "./a2ui-surface.tsx";

const first = applyA2uiMessage(
  {},
  {
    version: "1.0",
    createSurface: {
      surfaceId: "booking",
      catalogId: culmenCatalogId,
      dataModel: { name: "Ada" },
      components: [
        { id: "root", component: "TextField", label: "Name", value: { "@path": "/name" } },
      ],
    },
  },
);

export function Example() {
  const [surfaces, setSurfaces] = createSignal<A2uiSurfaces>(first);
  return (
    <A2uiSurface
      surface={surfaces()["booking"]!}
      catalogs={culmenCatalogs}
      onDataChange={(path, value) =>
        setSurfaces((all) =>
          applyA2uiMessage(all, {
            version: "1.0",
            updateDataModel: { surfaceId: "booking", path, value },
          }),
        )
      }
    />
  );
}
