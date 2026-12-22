import { finishes } from "../src/finishes.ts";
import type { IconShape } from "../src/model.ts";
import { buildIcon, createStage, discardIcon } from "../src/studio.ts";

export function createStudio(size: number) {
  const canvas = document.createElement("canvas");
  const { renderer, scene, camera } = createStage(canvas);
  renderer.setPixelRatio(1);
  renderer.setSize(size, size, false);
  return (shape: IconShape) => {
    const icon = buildIcon(shape, finishes.porcelain);
    scene.add(icon.turned);
    renderer.render(scene, camera);
    const picture = canvas.toDataURL("image/webp", 0.9);
    discardIcon(icon);
    return picture;
  };
}
