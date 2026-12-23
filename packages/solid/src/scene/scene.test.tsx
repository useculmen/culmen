import "@culmen/css/scene.css";
import { describeScene } from "@culmen/conformance/scene";
import { nothingYetScene, offlineScene } from "@culmen/icons/scenes";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vitest";
import { Scene } from "./scene.tsx";

describeScene((props, container) => {
  const dispose = render(() => <Scene {...props} scene={nothingYetScene} />, container);
  flush();
  return dispose;
});

test("draws the scene it changes to", () => {
  const [scene, setScene] = createSignal(nothingYetScene);
  const container = document.createElement("div");
  const dispose = render(() => <Scene scene={scene()} />, container);
  flush();
  setScene(offlineScene);
  flush();
  expect([...container.querySelectorAll("path")].map((path) => path.getAttribute("d"))).toEqual(
    offlineScene.shapes.map(({ d }) => d),
  );
  dispose();
});
