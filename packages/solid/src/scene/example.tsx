import "@culmen/css/empty.css";
import "@culmen/css/scene.css";
import { nothingYetScene } from "@culmen/icons/scenes";
import { Empty } from "../empty/empty.tsx";
import { Scene } from "./scene.tsx";

export function Example() {
  return (
    <Empty
      media={<Scene scene={nothingYetScene} />}
      title="No projects yet"
      description="Create a project to start tracking work."
    />
  );
}
