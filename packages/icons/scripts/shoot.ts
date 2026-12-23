import type { Finish } from "../src/finishes.ts";
import type { IconShape } from "../src/model.ts";
import { buildIcon, createStage, discardIcon, turnIcon, views, type View } from "../src/studio.ts";

export function createStudio(size: number) {
  const canvas = document.createElement("canvas");
  const { renderer, scene, camera } = createStage(canvas);
  renderer.setPixelRatio(1);
  renderer.setSize(size, size, false);
  return (shape: IconShape, finish: Finish) => {
    const icon = buildIcon(shape, finish);
    scene.add(icon.turned);
    const pictures = (Object.keys(views) as View[]).map((view) => {
      turnIcon(icon, views[view]);
      renderer.render(scene, camera);
      return [view, canvas.toDataURL("image/webp", 0.9)] as const;
    });
    discardIcon(icon);
    return pictures;
  };
}
