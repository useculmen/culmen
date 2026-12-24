import "@culmen/css/scene.css";
import { describeScene } from "@culmen/conformance/scene";
import { nothingYetScene, offlineScene } from "@culmen/icons/scenes";
import { expect, test } from "vitest";
import { mount, mountWith } from "../story-support/mount.tsx";
import { Scene } from "./index.ts";

describeScene(({ class: className, ...props }, container) =>
  mount(<Scene {...props} className={className} scene={nothingYetScene} />, container),
);

test("draws the scene it changes to", () => {
  const container = document.createElement("div");
  const { set, dispose } = mountWith(
    nothingYetScene,
    (scene) => <Scene scene={scene} />,
    container,
  );
  set(offlineScene);
  expect([...container.querySelectorAll("path")].map((path) => path.getAttribute("d"))).toEqual(
    offlineScene.shapes.map(({ d }) => d),
  );
  dispose();
});
