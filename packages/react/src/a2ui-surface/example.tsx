"use client";

import "@culmen/css/a2ui-surface.css";
import { applyA2uiMessage, type A2uiSurfaces } from "@culmen/core/adapters/a2ui";
import { culmenCatalogId } from "@culmen/core/adapters/a2ui-catalog";
import { useState } from "react";
import { culmenCatalogs } from "../a2ui-catalog/index.ts";
import { A2uiSurface } from "./index.ts";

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
  const [surfaces, setSurfaces] = useState<A2uiSurfaces>(first);
  return (
    <A2uiSurface
      surface={surfaces["booking"]!}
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
