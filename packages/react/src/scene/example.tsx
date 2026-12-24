"use client";

import "@culmen/css/empty.css";
import "@culmen/css/scene.css";
import { nothingYetScene } from "@culmen/icons/scenes";
import { Empty } from "../empty/index.ts";
import { Scene } from "./index.ts";

export function Example() {
  return (
    <Empty
      media={<Scene scene={nothingYetScene} />}
      title="No projects yet"
      description="Create a project to start tracking work."
    />
  );
}
